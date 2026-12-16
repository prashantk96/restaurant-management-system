# Platform administration
Publish firestore.rules in Firebase Console before using super-admin.html.
In Authentication create or choose a trusted platform owner. In Firestore create platformAdmins/{AUTH_UID} with string role = super. Only console administrators can grant platform access.
Open https://gradpie.com/super-admin.html and sign in. Create a restaurant and branch, then assign an existing Authentication UID to the branch. Branch IDs are globally unique. Existing demo branch remains compatible; assign it to a restaurant to enable restaurant controls. Restaurant and branch disabling blocks public menu access and branch admin writes. Existing member permissions are preserved.
Logo is an HTTPS URL, not an upload. QR generation is not included in this phase.