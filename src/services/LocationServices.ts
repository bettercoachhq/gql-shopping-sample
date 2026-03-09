import { Service } from 'typedi'

import type { LocationListResponse } from '../domain/location/Place'
import type { LocationRepository } from '../repositories/LocationRepository'

@Service()
export class LocationService {
    constructor(private locationRepository: LocationRepository) {}

    async getPlaces(): Promise<LocationListResponse | null> {
        return await this.locationRepository.getPlaces()
    }

    async uploadPlaces(places: any): Promise<string | null> {
        return await this.locationRepository.uploadPlaces(places)
    }

    // Other service methods...
}
