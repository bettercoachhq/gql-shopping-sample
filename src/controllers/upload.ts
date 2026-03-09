import fs from 'node:fs'
import csvParser from 'csv-parser'
import type { Request, Response } from 'express'
import { CountyModel } from '../entities/Place'
import { LocationService } from '../services/LocationServices'
import { Container } from '../utils/DIContainer'

const locationService = Container.get(LocationService)

export async function placesUpload(req: Request, res: Response): Promise<void> {
    if (!req.file) {
        res.status(400).json('No file uploaded')
        return
    }

    const jsonData: any[] = []

    try {
        // Read and parse the uploaded CSV file
        fs.createReadStream(req.file.path)
            .pipe(csvParser())
            .on('data', (row) => {
                jsonData.push(row)
            })
            .on('end', async () => {
                try {
                    const places = await processPlaces(jsonData)

                    // Upload the places to the database via your service
                    await locationService?.uploadPlaces(places)

                    if (req.file) {
                        fs.unlinkSync(req.file.path) // Remove file after processing
                    }

                    res.status(200).json('CSV data uploaded and processed')
                } catch (error) {
                    console.error(error)
                    res.status(500).json('Error processing CSV')
                }
            })
    } catch (error) {
        console.error(error)
        res.status(500).json('Error processing CSV')
    }
}

async function processPlaces(data: any[]) {
    const places: any[] = [] // Initialize an array to store places

    for (const row of data) {
        const countyName = row.Region // Assuming "Region" is the county
        const placeName = row.Name
        const lat = Number.parseFloat(row.Lat)
        const long = Number.parseFloat(row.Long)
        const coordinates = [long, lat] // Longitude first in GeoJSON format
        const geoLocation = { type: 'Point', coordinates }

        // Look up the county from the database by its name
        const county = await CountyModel.findOne({ name: countyName })

        if (county) {
            const place = {
                name: placeName,
                geoLocation,
                popular: false, // Set to false as per your requirement
                county: county._id // Reference to the county ID
            }

            // Push the place object to the places array
            places.push(place)
        } else {
            console.warn(`County not found: ${countyName}`)
        }
    }

    return places // Return the array of places
}
