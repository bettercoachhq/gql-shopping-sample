import { Query, Resolver } from 'type-graphql'
import { LocationListResponse } from '../domain/location/Place'
import { User } from '../domain/users/User'
import { LocationService } from '../services/LocationServices'
import { Container } from '../utils/DIContainer'

@Resolver(User)
export class LocationResolver {
    private locationService = Container.get(LocationService)

    @Query(() => LocationListResponse)
    getPlaces(): Promise<LocationListResponse | null> {
        return this.locationService.getPlaces()
    }
    // Other resolver methods...
    // updateShopShipping -> product level
}
