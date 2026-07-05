const prodToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiNmE1NGNkNzMtZGZjNi00MmI5LTliYzYtYjVkZjhkNzczYTIwIiwiZW1haWwiOiJpdEBjeXRpY29ycC5jb20iLCJyb2xlIjoiQUQiLCJ0ZW5hbnRfaWQiOiI4NGQ5OTAxOC00MWNkLTQxYzAtOWJmYS0zMzE5NjE1YzIzMzciLCJyb2xlX2lkIjoiZDY2YTRmNzQtMGUwOC00NTk4LWFmYmEtYmJiMDg3Zjg0NGVlIiwiaXNfcmVtZW1iZXJfbWUiOmZhbHNlLCJyb2xlcyI6W3siaWQiOiJkNjZhNGY3NC0wZTA4LTQ1OTgtYWZiYS1iYmIwODdmODQ0ZWUiLCJuYW1lIjoiYWRtaW4iLCJzbHVnIjoiQUQiLCJ0ZW5hbnRfaWQiOm51bGx9XSwiaWF0IjoxNzgzMjU3NzA3LCJleHAiOjE3ODMyNTg2MDd9.au935qAWIgje6hUSeQe13mWklwX3h5KPN9ttw8HpPtk";

const decode = (token) => {
    const parts = token.split('.');
    return JSON.parse(Buffer.from(parts[1], 'base64').toString());
};

console.log(JSON.stringify(decode(prodToken).roles, null, 2));
