// HTTP LAN playtests cannot rely on SubtleCrypto. HTTPS and localhost use the native path.
export async function gameDigest(algorithm,bytes){
 if(globalThis.crypto?.subtle)return crypto.subtle.digest(algorithm,bytes);
 if(algorithm!=='SHA-256')throw new Error('Unsupported game asset digest');
 const {sha256}=await import('@noble/hashes/sha2');
 const input=ArrayBuffer.isView(bytes)?new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength):new Uint8Array(bytes);
 return sha256(input).buffer;
}
