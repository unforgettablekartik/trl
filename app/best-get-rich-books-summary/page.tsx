import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CategoryPage from '../../components/CategoryPage';
import { CATEGORIES } from '../../data/books';
import { categoryMetadata } from '../../lib/seo';

const category = CATEGORIES.find(c => c.slug === 'best-get-rich-books-summary');

export const metadata: Metadata = category ? categoryMetadata(category) : {};

export default function GetRichBooksPage() {
  if (!category) notFound();

  return (
    <CategoryPage
      categoryTitle={category.title}
      books={category.books}
      tags={category.tags}
    />
  );
}
