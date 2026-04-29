import { promisify } from 'util'
import { randomBytes, scrypt, timingSafeEqual } from 'crypto'

const scryptAsync = promisify(scrypt)

const KEYLEN = 64
const SEPARATOR = ':'

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = (await scryptAsync(password, salt, KEYLEN)) as Buffer
  return `${salt}${SEPARATOR}${derivedKey.toString('hex')}`
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  const [salt, storedKey] = hash.split(SEPARATOR)

  if (!salt || !storedKey) {
    return false
  }

  const derivedKey = (await scryptAsync(password, salt, KEYLEN)) as Buffer
  const storedKeyBuffer = Buffer.from(storedKey, 'hex')

  if (derivedKey.length !== storedKeyBuffer.length) {
    return false
  }

  return timingSafeEqual(derivedKey, storedKeyBuffer)
}
