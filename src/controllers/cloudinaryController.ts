import type { Request, Response } from 'express'
import { MediaService } from '../services/MediaService'
import { Container } from '../utils/DIContainer'

const mediaService = Container.get(MediaService)

export async function cloudinaryUploadFiles(req: Request, res: Response) {
    // Check if req.file exists
    if (!req.file) {
        return res.status(400).json({ error: 'No file provided' })
    }

    // Handle image file upload
    const b64 = Buffer?.from(req.file.buffer).toString('base64')
    const dataURI = `data:${req.file.mimetype};base64,${b64}`

    const cldRes = await mediaService.uploadFiles(dataURI, req?.file?.mimetype)

    if (!cldRes) {
        return res.status(500).json({
            public_id: null,
            secure_url: null
        })
    }

    // Check if cldRes contains the necessary properties
    if (!cldRes.public_id || !cldRes.secure_url) {
        return res.status(500).json({
            public_id: null,
            secure_url: null
        })
    }

    return res.status(200).json({
        public_id: cldRes?.public_id,
        secure_url: cldRes?.secure_url
    })
}

export async function cloudinaryDeleteFiles(req: Request, res: Response) {
    const publicId: string = (req.params?.publicId as string) || ''

    const data = await mediaService.deleteFile(publicId)
    if (!data) {
        return res.status(200).json({
            message: 'an error occured',
            status: 'fail'
        })
    }
    return res.status(200).json({
        message: 'deleted successfully',
        status: 'ok'
    })
}
