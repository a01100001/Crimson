// Prints a new VAPID key pair for Web Push. Run once: npm run gen:vapid
// Put the public key in NEXT_PUBLIC_VAPID_PUBLIC_KEY (Vercel) and VAPID_PUBLIC_KEY
// (Supabase secrets); the private key ONLY in Supabase secrets as VAPID_PRIVATE_KEY.
import webpush from 'web-push';
const k = webpush.generateVAPIDKeys();
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}\nVAPID_PRIVATE_KEY=${k.privateKey}`);
