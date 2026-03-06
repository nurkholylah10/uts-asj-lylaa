const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const Minio = require('minio');
const multer = require('multer');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Database
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, {
    host: process.env.DB_HOST,
    dialect: 'postgres',
    logging: false
});

const User = sequelize.define('User', {
    name: DataTypes.STRING,
    email: { type: DataTypes.STRING, validate: { isEmail: true } },
    photoUrl: DataTypes.STRING,
    photoName: DataTypes.STRING
});

// MinIO
const minioClient = new Minio.Client({
    endPoint: process.env.MINIO_ENDPOINT,
    port: 9000,
    useSSL: false,
    accessKey: process.env.MINIO_ACCESS_KEY,
    secretKey: process.env.MINIO_SECRET_KEY
});

const bucketName = 'profiles';

async function initApp() {
    let connected = false;
    while (!connected) {
        try {
            await sequelize.authenticate();
            await sequelize.sync();

            if (!(await minioClient.bucketExists(bucketName))) {
                await minioClient.makeBucket(bucketName, 'us-east-1');

                const policy = {
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Principal: { AWS: ["*"] },
                        Action: ["s3:GetObject"],
                        Resource: [`arn:aws:s3:::${bucketName}/*`]
                    }]
                };

                await minioClient.setBucketPolicy(bucketName, JSON.stringify(policy));
            }

            console.log('✅ Services Ready');
            connected = true;

        } catch (err) {
            console.log('❌ Retrying in 5s...', err.message);
            await new Promise(res => setTimeout(res, 5000));
        }
    }
}

/* ================= MULTER ================= */

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // max 5MB
});

// CREATE
app.post('/users', upload.single('photo'), async (req, res) => {
    try {

        // VALIDASI
        if (!req.body.name || !req.body.email) {
            return res.status(400).json({ message: "Name dan email wajib diisi" });
        }

        if (!req.file) {
            return res.status(400).json({ message: "Photo wajib diupload" });
        }

        const host = req.get('host').split(':')[0];

        const fileName = `${Date.now()}-${req.file.originalname}`;

        await minioClient.putObject(bucketName, fileName, req.file.buffer);

        const photoUrl = `http://${host}:9000/${bucketName}/${fileName}`;

        const user = await User.create({
            name: req.body.name,
            email: req.body.email,
            photoUrl,
            photoName: fileName
        });

        res.status(201).json(user);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ================= READ ALL ================= */

app.get('/users', async (req, res) => {
    try {

        const users = await User.findAll();

        res.status(200).json(users);

    } catch (err) {

        res.status(500).json({ error: err.message });

    }
});

// READ by ID
app.get('/users/:id', async (req, res) => {
    try {

        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        res.status(200).json(user);

    } catch (err) {

        res.status(500).json({ error: err.message });

    }
});

// UPDATE
app.put('/users/:id', upload.single('photo'), async (req, res) => {
    try {

        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        const host = req.get('host').split(':')[0];

        let updateData = {
            name: req.body.name,
            email: req.body.email
        };

        if (req.file) {

            // Hapus file lama di MinIO
            if (user.photoName) {
                await minioClient.removeObject(bucketName, user.photoName);
            }

            const fileName = `${Date.now()}-${req.file.originalname}`;

            await minioClient.putObject(bucketName, fileName, req.file.buffer);

            updateData.photoName = fileName;
            updateData.photoUrl = `http://${host}:9000/${bucketName}/${fileName}`;
        }

        await user.update(updateData);

        res.status(200).json(user);

    } catch (err) {

        res.status(500).json({ error: err.message });

    }
});

// DELETE
app.delete('/users/:id', async (req, res) => {
    try {

        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        // hapus file MinIO
        if (user.photoName) {
            await minioClient.removeObject(bucketName, user.photoName);
        }

        await user.destroy();

        res.status(200).json({ message: 'Deleted' });

    } catch (err) {

        res.status(500).json({ error: err.message });

    }
});

initApp().then(() => app.listen(8080));
