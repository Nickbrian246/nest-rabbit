import { Body, Controller, Post } from '@nestjs/common';
import { BuyBookDto } from '@app/common';
import { GatewayService } from './gateway.service';

@Controller('books')
export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Post('buy')
  buyBook(@Body() buyBookDto: BuyBookDto) {
    console.log('GatewayController.buyBook() called with:', buyBookDto);
    return this.gatewayService.buyBook(buyBookDto);
  }
}
