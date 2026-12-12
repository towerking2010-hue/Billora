import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function key() {
 const encoded=process.env.GMAIL_TOKEN_ENCRYPTION_KEY;
 if(!encoded)throw new Error("GMAIL_TOKEN_ENCRYPTION_KEY is not configured.");
 const value=Buffer.from(encoded,"base64");
 if(value.length!==32)throw new Error("GMAIL_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
 return value;
}
export function encryptToken(plain:string) {
 const iv=randomBytes(12);const cipher=createCipheriv("aes-256-gcm",key(),iv);
 const encrypted=Buffer.concat([cipher.update(plain,"utf8"),cipher.final()]);
 return {ciphertext:encrypted.toString("base64"),iv:iv.toString("base64"),tag:cipher.getAuthTag().toString("base64")};
}
export function decryptToken(ciphertext:string,iv:string,tag:string) {
 const decipher=createDecipheriv("aes-256-gcm",key(),Buffer.from(iv,"base64"));
 decipher.setAuthTag(Buffer.from(tag,"base64"));
 return Buffer.concat([decipher.update(Buffer.from(ciphertext,"base64")),decipher.final()]).toString("utf8");
}
