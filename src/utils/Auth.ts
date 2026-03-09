import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import type { IAccessBody, IAuthBody } from '../types/auth'
import type { role as roles } from '../types/enums'

function cipherSecret(decodedSecret: string): string {
    const initializationVector = crypto.randomBytes(16)
    const hashedEncryptionKey = crypto
        .createHash('sha256')
        .update(process.env.SHOPI_SECRET!)
        .digest('hex')
        .substring(0, 32)
    const cipher = crypto.createCipheriv('aes256', hashedEncryptionKey, initializationVector)

    let encryptedData = cipher.update(Buffer.from(decodedSecret, 'utf-8'))
    encryptedData = Buffer.concat([encryptedData, cipher.final()])

    return `${initializationVector.toString('hex')}:${encryptedData.toString('hex')}`
}

function decipherSecret(secret: string): string {
    if (!secret) {
        throw new Error('Secret is required')
    }

    const parts = secret.split(':')
    if (parts.length !== 2) {
        throw new Error('Invalid secret format')
    }

    const [initializationVectorAsHex, encryptedDataAsHex] = parts

    const initializationVector = Buffer.from(initializationVectorAsHex, 'hex')
    const hashedEncryptionKey = crypto
        .createHash('sha256')
        .update(process.env.SHOPI_SECRET!)
        .digest('hex')
        .substring(0, 32)

    const decipher = crypto.createDecipheriv('aes256', hashedEncryptionKey, initializationVector)

    let decryptedText = decipher.update(Buffer.from(encryptedDataAsHex, 'hex'))
    decryptedText = Buffer.concat([decryptedText, decipher.final()])

    return decryptedText.toString()
}

export function isValidSecret(secret: string): boolean {
    const decodedSecret = decipherSecret(secret)
    return decodedSecret.split(';').pop() === process.env.SHOPI_SECRET!
}

export function generateAccessToken(userId: string, roles: roles[]): string {
    const decodedSecret = `${userId};${roles.join('-')};${process.env.SHOPI_SECRET!}`
    const secret = cipherSecret(decodedSecret)

    const accessBody: IAccessBody = {
        id: userId,
        roles,
        secret
    }

    return jwt.sign(accessBody, process.env.SHOPI_SECRET!)
}

export function decodeAccessToken(accessToken: string): IAccessBody {
    const decodedJWT = jwt?.verify(accessToken, process.env.SHOPI_SECRET!)
    return decodedJWT as IAccessBody
}

export function generateAuthToken(payload: IAuthBody): string {
    return jwt?.sign(payload, process.env.SHOPI_SECRET!)
}

/* const auth = async (context: any): Promise<any> => {
  const userInSession = context.user

  if (userInSession) {
    return {
      errors: null,
      user: userInSession,
    }
  }

  return {
    errors: {
      key: 'login',
      message: 'please login',
    },
    user: null,
  }
} */

// export default auth
