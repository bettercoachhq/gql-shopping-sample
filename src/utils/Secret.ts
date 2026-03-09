import fs from 'node:fs'
import dotenv from 'dotenv'

if (fs.existsSync('.env')) {
    dotenv.config({ path: '.env' })
} else {
    dotenv.config({ path: '.env.example' })
}
export const ENVIRONMENT = process.env.NODE_ENV

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!
export const PORT = process.env.PORT
export const NODE_ENV = process.env.NODE_ENV!
export const FE_URL = process.env.FRONTEND_URL!
export const API_URL = process.env.API_URL!
export const BASE_DOMAIN = process.env.BASE_DOMAIN!

// const prod = ENVIRONMENT === 'production'
export const SESSION_SECRET = process.env.SESSION_SECRET!
export const MONGODB_URI = process.env.MONGODB_URI!
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY!
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET!
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME!
export const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY!
export const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY!

if (!MONGODB_URI) {
    process.exit(1)
}
