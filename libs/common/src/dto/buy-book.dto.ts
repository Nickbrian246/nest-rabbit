import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

/**
 * Body sent to the gateway's POST /books/buy endpoint and forwarded
 * (over TCP) to the producer.
 */
export class BuyBookDto {
  @IsString()
  @IsNotEmpty()
  bookId: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsString()
  @IsNotEmpty()
  buyerId: string;
}
