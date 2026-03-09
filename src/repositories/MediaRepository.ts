import { v2 as cloudinary } from 'cloudinary'
import { Service } from 'typedi'
import type { Media } from '../domain/product/Product'
import { handleErrorResponse } from '../utils/graphql'

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})

@Service()
export class MediaRepository {
    async uploadFiles(dataURI: string, mimetype: string): Promise<Media> {
        try {
            let uploadOptions: Record<string, any> = {
                resource_type: mimetype.startsWith('image') ? 'image' : 'video',
                quality: 'auto:best',
                fetch_format: 'auto',
                folder: 'shopi_uploads', // Organizing uploads in Cloudinary
                use_filename: true,
                unique_filename: false,
                overwrite: false
            }

            if (mimetype.startsWith('image')) {
                uploadOptions = {
                    ...uploadOptions,
                    width: 1200, // Standard e-commerce size
                    height: 1500, // Ensures proper aspect ratio
                    crop: 'limit',
                    progressive: true // Faster rendering
                }
            } else {
                uploadOptions = {
                    ...uploadOptions,
                    duration: 60 // Max 60s video
                }
            }

            const res = await cloudinary.uploader.upload(dataURI, uploadOptions)

            return res as Media
        } catch (error) {
            console.error('Cloudinary upload failed:', error)
            throw handleErrorResponse(500, 'Failed to upload media')
        }
    }

    async deleteFile(id: string): Promise<any> {
        try {
            return await cloudinary.uploader.destroy(id)
        } catch (error) {
            console.error('Error deleting media:', error)
            throw handleErrorResponse(500, 'An error occurred while deleting media')
        }
    }
}
