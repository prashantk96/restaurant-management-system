<?php
require 'bootstrap.php';
$u=require_role(['super','admin']);
$b=(int)($_GET['branch']??0);
if(!$b){$rows=query("SELECT b.*,r.name restaurant FROM branches b JOIN restaurants r ON r.id=b.restaurant_id WHERE ?='super' OR r.id=?",[$u['role'],$u['restaurant_id']])->fetchAll();?><!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="style.css"><main><h1>Select branch</h1><a href="dashboard.php">Dashboard</a><?php foreach($rows as $row):?><article><a href="?branch=<?=$row['id']?>"><?=e($row['restaurant'].' / '.$row['name'])?></a></article><?php endforeach?></main><?php exit;}
branch_access($b,$u);
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
check_csrf();
$id=(int)($_POST['id']??0);
try{
if(($_POST['action']??'')==='delete'){
query('UPDATE dishes SET available=0 WHERE id=? AND branch_id=?',[$id,$b]);
}else{
$name=trim($_POST['name']??'');$category=trim($_POST['category']??'');
$price=filter_var($_POST['price']??'',FILTER_VALIDATE_FLOAT);
$discount=($_POST['discount']??'')===''?null:filter_var($_POST['discount'],FILTER_VALIDATE_FLOAT);
if(!$name||!$category||strlen($name)>150||strlen($category)>100||$price===false||$price<0||$price>99999999||($discount!==null&&($discount===false||$discount<0||$discount>$price)))throw new RuntimeException('Invalid dish or price');
$old=$id?query('SELECT * FROM dishes WHERE id=? AND branch_id=?',[$id,$b])->fetch():null;
if($id&&!$old)throw new RuntimeException('Dish not found');
$photo=$old['photo']??null;
if(isset($_FILES['photo'])&&$_FILES['photo']['error']!==UPLOAD_ERR_NO_FILE){
$f=$_FILES['photo'];if($f['error']!==UPLOAD_ERR_OK||$f['size']>3000000)throw new RuntimeException('Image upload failed or exceeds 3 MB');
$mime=(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);$ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$mime]??null;
if(!$ext||!getimagesize($f['tmp_name']))throw new RuntimeException('Use JPEG, PNG or WebP');
$dir=__DIR__.'/uploads';if(!is_dir($dir)&&!mkdir($dir,0755,true))throw new RuntimeException('Upload directory unavailable');
$photo='uploads/'.bin2hex(random_bytes(16)).'.'.$ext;
if(!move_uploaded_file($f['tmp_name'],__DIR__.'/'.$photo))throw new RuntimeException('Cannot save image');
}
$v=[$name,$category,trim($_POST['description']??''),trim($_POST['ingredients']??''),$price,$discount,$photo,isset($_POST['veg'])?1:0,isset($_POST['available'])?1:0,isset($_POST['special'])?1:0];
if($id){query('UPDATE dishes SET name=?,category=?,description=?,ingredients=?,price=?,discount_price=?,photo=?,veg=?,available=?,special=? WHERE id=? AND branch_id=?',[...$v,$id,$b]);}
else{query('INSERT INTO dishes(name,category,description,ingredients,price,discount_price,photo,veg,available,special,branch_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[...$v,$b]);}
}
header('Location: menu-admin.php?branch='.$b);exit;
}catch(RuntimeException $ex){$error=$ex instanceof PDOException?'Unable to save dish':$ex->getMessage();}
}
$edit=(int)($_GET['edit']??0);
$d=$edit?query('SELECT * FROM dishes WHERE id=? AND branch_id=?',[$edit,$b])->fetch():[];
if(!$d)$d=[];
$rows=query('SELECT * FROM dishes WHERE branch_id=? ORDER BY category,name',[$b])->fetchAll();
?><!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Menu management</title><link rel="stylesheet" href="style.css"><main><a href="dashboard.php">Dashboard</a> · <a href="menu-admin.php">Switch branch</a><h1>Menu management</h1><p><?=e($error)?></p>
<form method="post" enctype="multipart/form-data"><h2><?=$d?'Edit dish':'Add dish'?></h2><input type="hidden" name="csrf" value="<?=e(csrf())?>"><input type="hidden" name="id" value="<?=e($d['id']??0)?>">
<label>Name<input name="name" required maxlength="150" value="<?=e($d['name']??'')?>"></label><label>Category<input name="category" required maxlength="100" value="<?=e($d['category']??'')?>"></label>
<label>Price (₹)<input type="number" min="0" step=".01" name="price" required value="<?=e($d['price']??'')?>"></label><label>Discount price (optional)<input type="number" min="0" step=".01" name="discount" value="<?=e($d['discount_price']??'')?>"></label>
<label>Description<textarea name="description"><?=e($d['description']??'')?></textarea></label><label>Ingredients<textarea name="ingredients"><?=e($d['ingredients']??'')?></textarea></label><label>Dish photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
<label><input style="width:auto;display:inline" type="checkbox" name="veg" <?=($d['veg']??1)?'checked':''?>> Vegetarian</label><label><input style="width:auto;display:inline" type="checkbox" name="available" <?=($d['available']??1)?'checked':''?>> Available</label><label><input style="width:auto;display:inline" type="checkbox" name="special" <?=($d['special']??0)?'checked':''?>> Today's special</label><button>Save dish</button></form>
<div class="grid"><?php foreach($rows as $row):?><article><?php if($row['photo']):?><img loading="lazy" src="<?=e($row['photo'])?>" alt="<?=e($row['name'])?>"><?php endif?><h2><?=e($row['name'])?></h2><p><?=e($row['category'])?> · ₹<?=e($row['price'])?> <?php if($row['discount_price']!==null):?> → ₹<?=e($row['discount_price'])?><?php endif?></p><p><?=$row['available']?'Available':'Sold out'?> · <?=$row['veg']?'Veg':'Non-veg'?></p><a href="?branch=<?=$b?>&edit=<?=$row['id']?>">Edit</a><form method="post"><input type="hidden" name="csrf" value="<?=e(csrf())?>"><input type="hidden" name="id" value="<?=$row['id']?>"><button name="action" value="delete">Mark unavailable</button></form></article><?php endforeach?></div></main></html>