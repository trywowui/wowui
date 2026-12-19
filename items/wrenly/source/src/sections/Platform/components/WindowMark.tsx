// The gold Wrenly tile that signs agent messages inside the product windows.
export function WindowMark({ className = '' }: { readonly className?: string }) {
  return (
    <span className={`grid flex-none place-items-center overflow-hidden bg-brand ${className}`}>
      <img
        src="./media/brand/wrenly-mark.svg"
        alt=""
        width="116"
        height="61"
        className="h-auto w-[70%] -scale-x-100"
      />
    </span>
  );
}
