<?php
require 'bootstrap.php';
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
check_csrf();
$u=query('SELECT * FROM users WHERE email=?',[trim($_POST['email']??'')])->fetch();
if($u && password_verify($_POST['password']??'', $u['password_hash'])){
session_regenerate_id(true);unset($u['password_hash']);$_SESSION['user']=$u;unset($_SESSION['csrf']);header('Location: dashboard.php');exit;
}
$error='Invalid email or password';usleep(350000);
}
?><!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Staff login</title><link rel="stylesheet" href="style.css"><main><h1>Restaurant staff login</h1><p><?=e($error)?></p><form method="post"><input type="hidden" name="csrf" value="<?=e(csrf())?>"><label>Email<input type="email" name="email" required></label><label>Password<input type="password" name="password" required></label><button>Sign in</button></form></main></html>