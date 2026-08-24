import { router, type Href } from 'expo-router';

export function go(href: Href | string) {
  router.push(href as Href);
}

export function goReplace(href: Href | string) {
  router.replace(href as Href);
}

export function homeHref(): Href {
  return '/';
}

export function catalogHref(params?: { category?: string; q?: string }): Href {
  if (params?.category || params?.q) {
    return { pathname: '/catalog', params };
  }
  return '/catalog';
}

export function productHref(id: string): Href {
  return { pathname: '/product/[id]', params: { id } };
}

export function orderHref(id: string): Href {
  return { pathname: '/orders/[id]', params: { id } };
}
