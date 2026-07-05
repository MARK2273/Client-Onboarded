const crypto = require('crypto');

const secretStr = "06ee9d6c48bb8374ac292de0d7d9d78ccdf2ba26dc7ac2d5ba1cbbdc9ee4c2afc259e4a21c4d2d637aa872bc8b23daeabc0a9af58420299053e8a1f0ebad8610";

const headerBase64 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";
const payloadBase64 = "eyJ1c2VyX2lkIjoiNmE1NGNkNzMtZGZjNi00MmI5LTliYzYtYjVkZjhkNzczYTIwIiwiZW1haWwiOiJpdEBjeXRpY29ycC5jb20iLCJyb2xlIjoiQUQiLCJ0ZW5hbnRfaWQiOiI4NGQ5OTAxOC00MWNkLTQxYzAtOWJmYS0zMzE5NjE1YzIzMzciLCJyb2xlX2lkIjoiZDY2YTRmNzQtMGUwOC00NTk4LWFmYmEtYmJiMDg3Zjg0NGVlIiwiaXNfcmVtZW1iZXJfbWUiOmZhbHNlLCJyb2xlcyI6W3siaWQiOiJkNjZhNGY3NC0wZTA4LTQ1OTgtYWZiYS1iYmIwODdmODQ0ZWUiLCJuYW1lIjoiYWRtaW4iLCJzbHVnIjoiQUQiLCJ0ZW5hbnRfaWQiOm51bGx9XSwiaWF0IjoxNzgzMjU3NzA3LCJleHAiOjE3ODMyNTg2MDd9";
const expectedSignature = "au935qAWIgje6hUSeQe13mWklwX3h5KPN9ttw8HpPtk";

const data = `${headerBase64}.${payloadBase64}`;

// Sign with secret
const hmac = crypto.createHmac('sha256', secretStr);
hmac.update(data);
const signature = hmac.digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

console.log("Calculated Signature:", signature);
console.log("Expected Signature:  ", expectedSignature);
console.log("Match?", signature === expectedSignature);
