import express, { type Router } from 'express'

import multer from 'multer'
import { cloudinaryDeleteFiles, cloudinaryUploadFiles } from '../controllers/cloudinaryController'
import { placesUpload } from '../controllers/upload'

const upload = multer({ dest: 'tmp/csv/' })

const memoryStorage = multer.memoryStorage()

const uploadWithMemoryStorage = multer({ storage: memoryStorage })

export function uploadRoutes(): Router {
    const router = express.Router()
    router.post('/cloudinary', uploadWithMemoryStorage.single('file'), cloudinaryUploadFiles)
    router.delete('/cloudinary/:publicId', cloudinaryDeleteFiles)
    router.post('/places', upload.single('file'), placesUpload)

    return router
}
