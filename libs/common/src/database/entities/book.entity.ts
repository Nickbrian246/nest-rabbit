import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Catalog book. Not written to yet — here for the future once the
 * gateway/producer start managing a real catalog.
 */
@Entity('books')
export class Book {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column()
  author: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: string;
}
