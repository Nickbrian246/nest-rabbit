import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PRODUCER_SERVICE, TCP_HOST, TCP_PORTS } from '@app/common';
import { GatewayController } from './gateway.controller';
import { GatewayService } from './gateway.service';

@Module({
  imports: [
    // Registers a TCP client the gateway uses to talk to the producer.
    ClientsModule.register([
      {
        name: PRODUCER_SERVICE,
        transport: Transport.TCP,
        options: { host: TCP_HOST, port: TCP_PORTS.PRODUCER },
      },
    ]),
  ],
  controllers: [GatewayController],
  providers: [GatewayService],
})
export class GatewayModule {}
