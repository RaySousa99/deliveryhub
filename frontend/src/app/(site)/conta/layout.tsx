import type { Metadata } from 'next';
import { AccountLayout } from '@/components/conta/account-layout';
export const metadata:Metadata={robots:{index:false,follow:false}};
export default function ContaLayout({children}:{children:React.ReactNode}) {return <AccountLayout>{children}</AccountLayout>;}
