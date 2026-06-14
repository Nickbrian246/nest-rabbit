import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * One row per "book.bought" event the consumer processes.
 */
@Entity('purchases')
export class Purchase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bookId: string;

  @Column()
  title: string;

  @Column('int')
  quantity: number;

  @Column()
  buyerId: string;

  @Column('timestamp')
  boughtAt: Date;

  @CreateDateColumn()
  processedAt: Date;
}
