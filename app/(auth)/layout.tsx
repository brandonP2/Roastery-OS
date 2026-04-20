export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f5f0ea] flex items-center justify-center px-4">
      {children}
    </div>
  );
}
