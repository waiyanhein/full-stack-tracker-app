import 'reflect-metadata';
import express, {Express} from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import {DeviceController} from './controllers/deviceController';
import Container, {Service} from 'typedi';
import {PgService} from './services/core/pgService';
import path from 'path';
import {asyncRequestHandler} from './core/request';
import {DeviceLocationController} from './controllers/deviceLocationController';
import {authenticate} from './middlewares/authenticate';

dotenv.config({
  path: path.resolve(
    __dirname,
    `${process.cwd()}/.env.${process.env.NODE_ENV}`,
  ),
});

// Application class that manages the application lifecycle, request pipeline, state, etc.
@Service()
export class Application {
  public express: Express;
  constructor() {
    this.express = express();
  }

  public async init() {
    this.express.use(express.urlencoded({extended: true}));
    this.express.use(express.json());
    this.express.use(helmet());
    this.express.use(hpp());
    this.express.disable('x-powered-by');
    this.express.use(cors());

    const pgService = Container.get(PgService);
    await pgService.connect();

    this.registerRoutes();
  }

  /**
   * @todo - refactor this into its own folder to separate concerns or if it becomes cubersome to maintain.
   */
  private registerRoutes() {
    const deviceController = Container.get(DeviceController);
    const deviceLocationController = Container.get(DeviceLocationController);
    this.express.post(
      '/device',
      asyncRequestHandler(async (req, res) => {
        await deviceController.register(req, res);
      }),
    );
    this.express.get(
      '/device/validate-session',
      asyncRequestHandler(async (req, res) => {
        await deviceController.validateSession(req, res);
      }),
    );
    this.express.post(
      '/device/refresh-session',
      asyncRequestHandler(async (req, res) => {
        await deviceController.refreshSession(req, res);
      }),
    );
    this.express.post(
      '/device-location',
      authenticate,
      asyncRequestHandler(async (req, res) => {
        await deviceLocationController.ingest(req, res);
      }),
    );
    this.express.get(
      '/device-location',
      authenticate,
      asyncRequestHandler(async (req, res) => {
        await deviceLocationController.findNearestLocations(req, res);
      }),
    );
    this.express.get(
      '/health',
      asyncRequestHandler(async (req, res) => {
        try {
          const pgService = Container.get(PgService);
          await pgService.connect();
          return res.status(200).json({
            status: 'healthy',
          });
        } catch (e) {
          return res.status(500).json({
            status: 'unhealthy',
          });
        }
      }),
    );
  }

  public start() {
    this.express.listen(3000, () => {
      console.log('Server is running on port 3000');
    });
  }
}
