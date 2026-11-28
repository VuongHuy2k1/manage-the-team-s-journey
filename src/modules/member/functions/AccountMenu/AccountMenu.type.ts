export interface AccountMenuProps {
  /** onBrand: đặt trên nền màu chủ đạo */
  tone?: 'onBrand' | 'onLight';
  /** Hiện nút gạt Thư giãn / Khám phá (mặc định có) */
  showMode?: boolean;
  /** Không còn dùng: cụm nút luôn gọn */
  compact?: boolean;
}
