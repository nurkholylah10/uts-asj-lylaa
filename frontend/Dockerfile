FROM nginx:alpine
# Hapus file default nginx
RUN rm /usr/share/nginx/html/*
# Salin file html kita ke direktori nginx
COPY index.html /usr/share/nginx/html/index.html
# Expose port 80 di dalam container
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
