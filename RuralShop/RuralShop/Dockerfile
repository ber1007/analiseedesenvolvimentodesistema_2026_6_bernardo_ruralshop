FROM php:8.3-apache-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends libonig-dev && docker-php-ext-install pdo_mysql mbstring opcache && a2enmod rewrite headers && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

COPY infra/apache.conf /etc/apache2/sites-available/000-default.conf
COPY infra/php.ini /usr/local/etc/php/conf.d/ruralshop.ini
COPY . /var/www/html

RUN mkdir -p public/uploads && chown -R www-data:www-data public/uploads && chmod 750 public/uploads

EXPOSE 80

CMD ["apache2-foreground"]
