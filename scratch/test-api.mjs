import { SignJWT } from 'jose';
import axios from 'axios';

async function test() {
  const JWT_SECRET = '1941efb2591fe415441892ccea4b74295b190b75fe9ddd0150cd73463822c7b20d2df9f18b64c525a95ed333c3c11ddb03f074d8ca5928f981a45a3db60e1e76';
  const roleId = 'd66a4f74-0e08-4598-afba-bbb087f844ee';
  const roleSlug = 'AD';
  const tenantId = '84d99018-41cd-41c0-9bfa-3319615c2337';
  const userId = '6a54cd73-dfc6-42b9-9bc6-b5df8d773a20';
  const email = 'it@cyticorp.com';

  const payload = {
    user_id: userId,
    email: email,
    role: roleSlug,
    tenant_id: tenantId,
    role_id: roleId,
    is_remember_me: false,
    roles: [
      {
        id: roleId,
        name: "admin",
        slug: roleSlug,
        tenant_id: null
      }
    ]
  };

  const secret = new TextEncoder().encode(JWT_SECRET);
  const jwt = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(secret);

  console.log("Token:", jwt);

  try {
    const response = await axios.get('http://localhost:3000/api/v1/appointments/admin-appointments', {
      headers: {
        Authorization: `Bearer ${jwt}`
      }
    });
    console.log("Success!", response.status);
    console.log("Data:", response.data);
  } catch (error) {
    if (error.response) {
      console.log("Error status:", error.response?.status);
      console.log("Error data:", error.response?.data);
    } else {
      console.log("Error message:", error.message);
    }
  }
}
test();
