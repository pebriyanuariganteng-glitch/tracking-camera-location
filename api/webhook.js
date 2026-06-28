const admin = require('firebase-admin');

// Inisialisasi Firebase Admin dengan Environment Variable
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        })
    });
}
const db = admin.firestore();

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).end();

    const notifikasiDoku = req.body;
    
    // Jika DOKU menyatakan pembayaran BERHASIL (SUCCESS)
    if (notifikasiDoku.transaction.status === 'SUCCESS') {
        const orderId = notifikasiDoku.order.invoice_number;
        
        // Mengekstrak UID yang kita sisipkan di orderId sebelumnya (ORDER-UID-RANDOM)
        const uid = orderId.split('-')[1]; 

        // Tambah 3 Bulan (90 Hari)
        const tigaBulanKedepan = new Date().getTime() + (90 * 24 * 60 * 60 * 1000);

        // Update database Firebase secara aman dari server
        await db.collection("users").doc(uid).set({
            expiryDate: tigaBulanKedepan,
            lastPaid: new Date().toISOString()
        }, { merge: true });
    }

    // Wajib merespon HTTP 200 agar DOKU tahu notifikasinya sudah kita terima
    res.status(200).send("OK");
}
