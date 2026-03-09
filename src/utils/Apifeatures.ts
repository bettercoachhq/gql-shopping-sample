import type { DocumentType } from '@typegoose/typegoose'
import type { PaginationOptions } from '../types/enums'

const paginate = async (Model: DocumentType<any>, options: PaginationOptions) => {
    try {
        let query = {}

        if (Model.modelName === 'Product') {
            query = {
                ...(options.after ? { _id: { $gt: options.after } } : {}),
                ...query,
                approved: true,
                $text: { $search: options.search }
            }
        }

        query = {
            ...(options.after ? { _id: { $gt: options.after } } : {}),
            ...query
        }

        let queryBuilder = Model.find(query)

        if (options.sortBy) {
            const sortOptions: Record<string, number> = {}
            sortOptions[options.sortBy] = options.sortDir === 'ASC' ? 1 : -1
            queryBuilder = queryBuilder.sort(sortOptions)
        }

        if (options.limitFields) {
            const fields = options.limitFields.split(',')
            queryBuilder = queryBuilder.select(fields.join(' '))
        }

        if (options.populateOptions) {
            queryBuilder = queryBuilder.populate(options.populateOptions)
        }

        const response = await queryBuilder.limit(options.first)

        const totalCount = await Model.countDocuments(/* query */)

        const endCursor = response.length > 0 ? response[response.length - 1]._id : null

        return {
            edges: response.map((node: any) => ({
                node,
                cursor: node._id
            })),
            pageInfo: {
                hasNextPage: response.length === options.first,
                endCursor,
                totalCount
            }
        }
    } catch (error) {
        console.error(error)
        throw new Error('Failed to paginate.')
    }
}

export default paginate
