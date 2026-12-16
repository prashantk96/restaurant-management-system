<?php
declare(strict_types=1);
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off','samesite'=>'Lax']);
session_start();
$db=new PDO(getenv('DB_DSN') ?: 'mysql:host=localhost;dbname=restaurant;charset=utf8mb4',getenv('DB_USER') ?: 'restaurant',getenv('DB_PASSWORD') ?: '',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
function query(string $sql,array $args=[]): PDOStatement {global $db;$s=$db->prepare($sql);$s->execute($args);return $s;}
function e($v): string {return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}
function csrf(): string {return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));}
function check_csrf(): void {if(!hash_equals(csrf(),(string)($_POST['csrf']??''))){http_response_code(403);exit('Invalid request');}}
function require_role(array $roles): array {$u=$_SESSION['user']??null;if(!$u || !in_array($u['role'],$roles,true)){http_response_code(403);exit('Access denied');}return $u;}
function branch_access(int $id,array $u): void {if(!query('SELECT id FROM branches WHERE id=? AND (?=\'super\' OR restaurant_id=?)',[$id,$u['role'],$u['restaurant_id']])->fetch()){http_response_code(403);exit('Branch access denied');}}
