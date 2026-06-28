const crypto = require('crypto');

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const { uid } = req.body; // Menerima UID dari HTML
    const clientId = process.env.DOKU_CLIENT_ID; 
    const secretKey = process.env.DOKU_SECRET_KEY;
    
    // Menyisipkan UID ke dalam Order ID agar Webhook nanti tahu siapa yang bayar
    const orderId = "ORDER-" + uid + "-" + Math.floor(Math.random() * 10000); 
    
    const requestBody = {
        order: { invoice_number: orderId, amount: 50000 },
        payment: { payment_due_date: 60 } 
    };

    const timestamp = new Date().toISOString().slice(0,19)+"Z";
    const requestTarget = "/checkout/v1/payment";
    const digest = crypto.createHash('sha256').update(JSON.stringify(requestBody)).digest('base64');
    const rawSignature = `Client-Id:${clientId}\nRequest-Id:${orderId}\nRequest-Timestamp:${timestamp}\nRequest-Target:${requestTarget}\nDigest:${digest}`;
    const signature = "HMACSHA256=" + crypto.createHmac('sha256', secretKey).update(rawSignature).digest('base64');

    try {
        const response = await fetch('https://api-sandbox.doku.com/checkout/v1/payment', {
            method: 'POST',
            headers: { 'Client-Id': clientId, 'Request-Id': orderId, 'Request-Timestamp': timestamp, 'Signature': signature, 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        const data = await response.json();
        res.status(200).json({ url_pembayaran: data.response.payment.url });
    } catch (error) { res.status(500).json({ error: "Gagal" }); }
}
