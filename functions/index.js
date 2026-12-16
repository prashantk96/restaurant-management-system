const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const {getStorage}=require('firebase-admin/storage');
initializeApp({storageBucket:'gradpie-23de4.firebasestorage.app'});
const db=getFirestore();
exports.deleteRestaurant=onCall({region:'asia-south1',timeoutSeconds:540},async req=>{
 let stage='authorization';
 try{
 if(!req.auth|| (await db.doc('platformAdmins/'+req.auth.uid).get()).data()?.role!=='super')throw new HttpsError('permission-denied','Super Admin required');
 const id=req.data?.restaurantId;
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(id))throw new HttpsError('invalid-argument','Invalid restaurant ID');
 stage='restaurant lookup';
 const restaurant=db.doc('restaurants/'+id),snap=await restaurant.get();
 if(!snap.exists())throw new HttpsError('not-found','Restaurant not found');
 if(req.data.confirmName!==snap.data().name)throw new HttpsError('invalid-argument','Restaurant name confirmation mismatch');
 stage='disable restaurant';
 await restaurant.update({enabled:false});
 const branches=await db.collection('branches').where('restaurantId','==',id).get();
 const job=db.doc('restaurantDeletionJobs/'+id);
 stage='load deletion manifest';
 const previous=(await job.get()).data()||{};
 await job.set({restaurantId:id,branchIds:[...new Set([...(previous.branchIds||[]),...branches.docs.map(x=>x.id)])],status:'running'},{merge:true});
 const users=new Set((await job.get()).data().userIds||[]);
 for(const b of branches.docs){for(const m of (await b.ref.collection('members').get()).docs)users.add(m.id)}
 await job.set({userIds:[...users]},{merge:true});
 stage='storage initialization';
 const bucket=getStorage().bucket();
 async function removeFiles(prefix){const [files]=await bucket.getFiles({prefix});for(const file of files)await file.delete({ignoreNotFound:true});}
 for(const bid of (await job.get()).data().branchIds){
  stage='remove staff assignments';
  for(const uid of users)await db.doc('staffBranches/'+uid+'/assignments/'+bid).delete();
  stage='remove branch images';
  await removeFiles('branches/'+bid+'/');
  stage='remove branch documents';
  await db.recursiveDelete(db.doc('branches/'+bid));
 }
 stage='remove exclusive authentication accounts';
 let deletedUsers=0;
 for(const uid of users){
  if(uid===req.auth.uid||(await db.doc('platformAdmins/'+uid).get()).exists)continue;
  const assignments=await db.collection('staffBranches/'+uid+'/assignments').get();
  if(!assignments.empty)continue;
  // Check legacy memberships too, including accounts created before the assignment index.
  const remaining=await db.collection('branches').get();
  let shared=false;for(const b of remaining.docs){if((await b.ref.collection('members').doc(uid).get()).exists){shared=true;break}}
  if(shared)continue;
  try{await getAuth().deleteUser(uid);deletedUsers++}catch(e){if(e.code!=='auth/user-not-found')throw e}
 }
 stage='remove restaurant images';
 await removeFiles('restaurants/'+id+'/');
 stage='remove restaurant documents';
 await db.recursiveDelete(restaurant);
 await job.delete();
 return {deleted:true,deletedUsers};
 }catch(err){if(err instanceof HttpsError)throw err;console.error('deleteRestaurant failed',{stage,code:err.code,message:err.message,stack:err.stack});throw new HttpsError('internal','Deletion failed at: '+stage+' (code: '+String(err.code||'unknown')+'). Check function logs before retrying.');}
});