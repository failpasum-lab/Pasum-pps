import { CalendarCheck2, ShieldCheck } from 'lucide-react';

interface UmSignInScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice?: string | null;
}

export function UmSignInScreen({
  onSignIn,
  isSigningIn,
  notice,
}: UmSignInScreenProps) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-sm card-3d rounded-3xl p-5 sm:p-7 space-y-5 sm:space-y-6">
        {/* Brand */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl btn-3d-navy inline-flex items-center justify-center">
            <CalendarCheck2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0f2942]">
              Pasum@pps
            </h1>
            <p className="text-sm font-medium text-slate-600 mt-0.5">
              Sistem Tempahan Bilik Masa Nyata
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 text-center leading-relaxed">
          Log masuk menggunakan akaun Google Universiti Malaya (
          <span className="font-mono text-xs font-semibold text-[#0f2942]">
            @um.edu.my
          </span>{' '}
          atau{' '}
          <span className="font-mono text-xs font-semibold text-[#0f2942]">
            @siswa.um.edu.my
          </span>
          ). Nama dan e-mel anda akan diambil secara automatik sebagai maklumat pemohon.
        </p>

        {notice && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 leading-relaxed shadow-inner"
          >
            {notice}
          </div>
        )}

        {/* Official-style 3D Google Sign-In button */}
        <button
          type="button"
          onClick={onSignIn}
          disabled={isSigningIn}
          className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl btn-3d text-slate-800 text-sm font-bold flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            className="w-5 h-5 shrink-0"
            aria-hidden="true"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <span>
            {isSigningIn ? 'Sedang log masuk...' : 'Log masuk dengan Google UM'}
          </span>
        </button>

        <div className="pt-3 border-t border-slate-200/70 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>Disokong untuk akaun rasmi Universiti Malaya</span>
        </div>
      </div>
    </div>
  );
}
