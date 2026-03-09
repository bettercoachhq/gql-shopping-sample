import mongoose from 'mongoose'
import { MONGODB_URI } from '../utils/Secret'

const connectDB = async () => {
    const db = MONGODB_URI!

    mongoose.connection.once('open', () => {
        console.log('MongoDB connected successfully')
    })

    mongoose.connection.on('error', (error) => {
        console.error('Error connecting to MongoDB:', error)
    })

    try {
        if (!db) {
            throw new Error('MONGO_URL environment variable is not defined.')
        }
        await mongoose.connect(db, {
            dbName: process.env.DB_NAME!
        })
    } catch (error) {
        console.error('Error connecting to MongoDB', error)
    }
}

export default connectDB
