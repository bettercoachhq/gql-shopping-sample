import { Service } from 'typedi'
import type { Media } from '../domain/product/Product'
import type { MediaRepository } from '../repositories/MediaRepository'

@Service()
export class MediaService {
    constructor(private mediaRepository: MediaRepository) {}

    async uploadFiles(dataURI: string, mimetype: string): Promise<Media> {
        return await this.mediaRepository.uploadFiles(dataURI, mimetype)
    }
    async deleteFile(publicId: string): Promise<Media> {
        return await this.mediaRepository.deleteFile(publicId)
    }
}
