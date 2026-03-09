import { GraphQLError } from 'graphql'
import { type HTTPCode, fetchHTTP } from './http'

function handleErrorResponse(code: HTTPCode, message: string, errorList: string[] = []): GraphQLError {
    return new GraphQLError(message, {
        extensions: {
            statusCode: code,
            code: fetchHTTP(code),
            message,
            errorList
        }
    })
}

export { handleErrorResponse }
