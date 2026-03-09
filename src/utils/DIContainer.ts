import { Container } from 'typedi'
import { LocationRepository } from '../repositories/LocationRepository'
import { MediaRepository } from '../repositories/MediaRepository'
import { MessagesRepository } from '../repositories/MessagesRepository'
import { OrderRepository } from '../repositories/OrderRepository'
import { PostRepository } from '../repositories/PostRepository'
import { ProductRepository } from '../repositories/ProductRepository'
import { UserRepository } from '../repositories/UserRepository'
import { LocationService } from '../services/LocationServices'
import { MediaService } from '../services/MediaService'
import { MessageService } from '../services/MessagesService'
import { MessagingService } from '../services/MessagingService'
import { OrderService } from '../services/OrderService'
import { PostService } from '../services/PostService'
import { ProductService } from '../services/ProductService'
import { UserService } from '../services/UserService'

Container.set(UserRepository, new UserRepository())
Container.set(UserService, new UserService(Container.get(UserRepository)))

Container.set(LocationRepository, new LocationRepository())
Container.set(LocationService, new LocationService(Container.get(LocationRepository)))

Container.set(ProductRepository, new ProductRepository())
Container.set(ProductService, new ProductService(Container.get(ProductRepository)))

Container.set(MediaRepository, new MediaRepository())
Container.set(MediaService, new MediaService(Container.get(MediaRepository)))

Container.set(PostRepository, new PostRepository())
Container.set(PostService, new PostService(Container.get(PostRepository)))

Container.set(OrderRepository, new OrderRepository())
Container.set(OrderService, new OrderService(Container.get(OrderRepository)))

Container.set(MessagesRepository, new MessagesRepository())
Container.set(MessageService, new MessageService(Container.get(MessagesRepository)))
Container.set(MessagingService, new MessagingService())

export { Container }
