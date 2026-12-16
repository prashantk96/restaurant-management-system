<?php
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require 'bootstrap.php';
if(count($argv)!==2){exit("Usage: php create-admin.php email@example.com\nProvide password via ADMIN_PASSWORD environment variable.\n");}
$p=getenv('ADMIN_PASSWORD');if(!$p || strlen($p)<12 || !filter_var($argv[1],FILTER_VALIDATE_EMAIL)){exit("Valid email and password of at least 12 characters required.\n");}
query("INSERT INTO users(email,password_hash,role) VALUES(?,?,'super')",[$argv[1],password_hash($p,PASSWORD_DEFAULT)]);echo "Super admin created.\n";