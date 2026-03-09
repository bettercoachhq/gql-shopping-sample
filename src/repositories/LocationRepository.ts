import { Service } from 'typedi'
import type { LocationListResponse } from '../domain/location/Place'
import { PlaceModel } from '../entities/Place'

@Service()
export class LocationRepository {
    async getPlaces(): Promise<LocationListResponse | null> {
        try {
            const result = await PlaceModel.aggregate([
                {
                    $lookup: {
                        from: 'counties', // The name of the County collection
                        localField: 'county',
                        foreignField: '_id',
                        as: 'countyInfo'
                    }
                },
                {
                    $unwind: '$countyInfo'
                },
                {
                    $group: {
                        _id: '$county',
                        id: { $first: '$countyInfo._id' },
                        name: { $first: '$countyInfo.name' },
                        number: { $first: '$countyInfo.number' },
                        places: {
                            $push: {
                                id: '$$ROOT._id',
                                name: '$$ROOT.name',
                                popular: '$$ROOT.popular',
                                geoLocation: '$$ROOT.geoLocation'
                            }
                        }
                    }
                },
                {
                    $sort: {
                        name: -1 // Sort by the 'name' field from countyInfo, which was extracted in $group
                    }
                }
            ])

            const response: LocationListResponse = {
                placeList: result
            }

            return response
        } catch (error) {
            console.error(error)
            throw new Error('Failed to fetch places:')
        }
    }

    async uploadPlaces(places: any[]): Promise<string | null> {
        try {
            // Perform a bulk insert of the places array into the PlacesModel
            await PlaceModel.insertMany(places)

            console.log('Places inserted successfully')
            return 'Ok'
        } catch (error) {
            console.error('Error inserting places:', error)
            throw new Error('Failed to upload places')
        }
    }
}
