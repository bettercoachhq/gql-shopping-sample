import { CountyModel } from '../entities/Place'

let cachedCounties: any[] = []

export const loadCountiesCache = async () => {
    cachedCounties = await CountyModel.find().select('_id name').lean()
}

export const getCachedCounties = () => cachedCounties
