const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const {getStorage}=require('firebase-admin/storage');
initializeApp();
const db=getFirestore();
exports.deleteRestaurant=onCall({region:'asia-south1',timeoutSeconds:540},async req=>{
 if(!req.auth|| (await db.doc('platformAdmins/'+req.auth.uid).get()).data()?.role!=='super')throw new HttpsError('permission-denied','Super Admin required');
 const id=req.data?.restaurantId;
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(id))throw new HttpsError('invalid-argument','Invalid restaurant ID');
 const restaurant=db.doc('restaurants/'+id),snap=await restaurant.get();
 if(!snap.exists())throw new HttpsError('not-found','Restaurant not found');
 if(req.data.confirmName!==snap.data().name)throw new HttpsError('invalid-argument','Restaurant name confirmation mismatch');
 await restaurant.update({enabled:false});
 const branches=await db.collection('branches').where('restaurantId','==',id).get();
 const job=db.doc('restaurantDeletionJobs/'+id);
 await job.set({restaurantId:id,branchIds:branches.docs.map(x=>x.id),status:'running'},{merge:true});
 const users=new Set((await job.get()).data().userIds||[]);
 for(const b of branches.docs){for(const m of (await b.ref.collection('members').get()).docs)users.add(m.id)}
 await job.set({userIds:[...users]},{merge:true});
 const bucket=getStorage().bucket();
 for(const bid of (await job.get()).data().branchIds){
  for(const uid of users)await db.doc('staffBranches/'+uid+'/assignments/'+bid).delete();
  await bucket.deleteFiles({prefix:'branches/'+bid+'/'});
  await db.recursiveDelete(db.doc('branches/'+bid));
 }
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
 await bucket.deleteFiles({prefix:'restaurants/'+id+'/'});
 await db.recursiveDelete(restaurant);
 await job.delete();
 return {deleted:true,deletedUsers};
});