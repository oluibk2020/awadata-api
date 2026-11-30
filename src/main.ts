import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { AppModule } from "./app.module";
import { TransformInterceptor } from "./transform.interceptor";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

async function createNestApp() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  // Security headers
  app.use((_req: any, res: any, next: () => void) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // CORS configuration
  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];

  const trustedOrigins = Array.from(
    new Set([
      ...configuredOrigins,
      "https://awadata-api.vercel.app",
      "https://awadata-api.onrender.com",
      "http://localhost:3000",
    ]),
  );

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || trustedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Accept",
      "Authorization",
      "X-Requested-With",
    ],
  });

  // Swagger configuration
  const swaggerConfig = new DocumentBuilder()
    .setTitle("AwaData Commons API")
    .setDescription("Community-governed data access infrastructure")
    .setVersion("0.1.0")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup("api/docs", app, document, {
    customCssUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui.min.css",
    customJs: [
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-bundle.js",
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-standalone-preset.js",
    ],
  });

  // Global response interceptor
  app.useGlobalInterceptors(new TransformInterceptor());

  return app;
}

// Application bootstrap
async function bootstrap() {
  const app = await createNestApp();

  const port = process.env.PORT ?? 3000;

  await app.listen(port);

  Logger.log(`AwaData Commons API running on port ${port}`, "Bootstrap");
}

bootstrap();
