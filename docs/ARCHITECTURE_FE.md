# Frontend Architecture & Technical Documentation

> Dokumentasi ini menyajikan cetak biru teknis, implementasi kode inti, dan standar operasional untuk pengembangan aplikasi frontend berskala besar (enterprise-grade) menggunakan Next.js.

---

## 1. Modular Feature-Based Architecture

Aplikasi dibagi menjadi modul-modul fitur yang mandiri. Prinsip utamanya adalah **isolasi domain**.

```
src/
├── app/                          # Layer 1: Routing & Layouts
├── features/                     # Layer 2: Domain Modules (Self-contained)
├── components/                   # Layer 3: Shared UI System (ui/ & patterns/)
├── lib/                          # Layer 4: Shared Infrastructure (Client, Auth, Permission)
├── stores/                       # Layer 5: Client State (Zustand)
├── constants/                    # Centralized Paths & Endpoints
├── hooks/                        # Global Reusable Hooks
└── styles/                       # Global Styles & Design Tokens
```

### Aturan Boundary (Linting Enabled)
- **Dependency Direction:** `app` → `features` → `components` → `lib`. Layer bawah dilarang mengimport dari layer atas.
- **Isolasi Fitur:** Fitur `orders` dilarang mengimport komponen atau utility langsung dari fitur `users`. Gunakan `features/_shared` untuk logika bisnis lintas domain.

---

## 2. Core Infrastructure Implementation

### 2.1 API Client (Axios + Refresh Token)
Implementasi client yang menangani otomatisasi retry pada error 401 dan normalisasi data.

```typescript
// lib/api-client.ts
import axios from 'axios';
import { AUTH_API } from '@/constants/api-endpoints';
import { ROUTES } from '@/constants/routes';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  timeout: 15000,
});

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized & Token Refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await apiClient.post(AUTH_API.REFRESH);
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Force Logout jika refresh pun gagal
        window.location.href = `${ROUTES.AUTH.LOGIN}?reason=expired`;
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(normalizeError(error));
  }
);
```

### 2.2 Global State & Session (Zustand)
Penyimpanan session user dan permission yang di-encrypt untuk keamanan di sisi client.

```typescript
// stores/auth-store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { encrypt, decrypt } from '@/lib/crypto'; // AES-GCM encryption

interface AuthState {
  user: User | null;
  permissions: string[]; // Disimpan dalam bentuk ter-encrypt di storage
  setSession: (user: User, permissions: string[]) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      permissions: [],
      setSession: (user, permissions) => set({ user, permissions }),
      clearSession: () => set({ user: null, permissions: [] }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => sessionStorage),
      // Middleware untuk enkripsi data sebelum masuk ke sessionStorage
      partialize: (state) => ({
        user: state.user,
        permissions: encrypt(JSON.stringify(state.permissions)),
      }),
    }
  )
);
```

### 2.3 Environment Validation (Zod)
Menjamin aplikasi tidak berjalan jika konfigurasi `.env` tidak valid.

```typescript
// lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_NODE_ENV: z.enum(['development', 'production', 'test']),
});

export const env = envSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_NODE_ENV: process.env.NODE_ENV,
});
```

---

## 3. Component & UI Architecture

### 3-Tier UI System
1. **Tier 1 (UI Primitives):** Menggunakan `shadcn/ui` yang di-customize. Stateless dan murni fokus pada presentasi.
2. **Tier 2 (UI Patterns):** Komponen komposit seperti `DataTable` atau `StateView` yang menyediakan abstraksi loading, error, dan empty states.
3. **Tier 3 (Feature Components):** Komponen yang membungkus logika bisnis dan API hooks.

### Data Management Pattern (TanStack Query)
Memisahkan pengambilan data (fetching) dari komponen UI untuk kemudahan pengujian.

```typescript
// features/orders/queries.ts
export const useOrdersList = (params: OrderParams) => {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: () => orderApi.getList(params),
    staleTime: 30000, // Sinkronisasi otomatis data setiap 30 detik
  });
};

export const useApproveOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderApi.approve,
    onSuccess: () => {
      // Invalidation otomatis agar data UI tetap sync (Real-time feel)
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
};
```

---

## 4. Security & Access Control (RBAC)

### 4.1 Route-Level Protection (Middleware)
Proteksi halaman di level edge (sebelum request sampai ke server/browser).

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth'; // NextAuth instance

export async function middleware(request: NextRequest) {
  const session = await auth();
  const isProtected = request.nextUrl.pathname.startsWith('/dashboard');

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}
```

### 4.2 Component-Level Protection (Hook)
Menyembunyikan atau menonaktifkan elemen UI berdasarkan permission user.

```tsx
// hooks/use-permission.ts
export const usePermission = () => {
  const { permissions } = useAuthStore();
  const hasPermission = (key: string) => permissions.includes(key);

  return { hasPermission };
};

// Penggunaan di Komponen
const OrderActions = () => {
  const { hasPermission } = usePermission();

  return (
    <>
      <Button onClick={viewDetails}>Detail</Button>
      {hasPermission('orders:delete') && (
        <Button variant="danger" onClick={handleDelete}>Hapus</Button>
      )}
    </>
  );
};
```

---

## 5. Performance Optimization Checklist

| Strategi | Implementasi | Tujuan |
|----------|--------------|--------|
| **Virtualization** | `@tanstack/react-virtual` | Menangani render ribuan baris data tabel tanpa lag. |
| **Code Splitting** | `dynamic()` import | Mengurangi bundle size awal dengan lazy-loading komponen berat. |
| **Prefetching** | `queryClient.prefetchQuery` | Mengambil data halaman tujuan saat user hover, membuat navigasi sekejap (instant). |
| **Asset Optimization** | Next.js `<Image/>` | Konversi otomatis ke WebP dan lazy-load gambar. |
| **Bundle Analysis** | `@next/bundle-analyzer` | Mendeteksi library besar yang merusak performa build. |

---

## 6. Development Standard Operating Procedure (SOP)

### Code Quality Gate (SonarQube)
Setiap Pull Request harus melewati *quality gate* dengan standar:
- **Code Coverage:** ≥ 80% untuk core logic.
- **Maintainability Grade:** A.
- **Security Hotspot:** 0.

### Commit & Deployment
1. Menggunakan **Conventional Commits** (`feat:`, `fix:`, `refactor:`).
2. **Commitlint** & **Husky** mencegah commit yang tidak sesuai standar.
3. Deploy otomatis ke staging setiap kali merge ke branch `develop`.

---

**Penutup:**
Arsitektur ini didesain untuk pertumbuhan jangka panjang. modularitas memastikan bahwa tim yang bertambah besar tidak akan saling bertabrakan (code conflict), dan pemilihan library menjamin performa aplikasi tetap prima seiring bertambahnya data.
