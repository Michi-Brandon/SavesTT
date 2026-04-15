import argparse
import os
from datetime import datetime

import cv2 as cv
import numpy as np
import yaml


BACKENDS = {
    "auto": None,
    "msmf": cv.CAP_MSMF,
    "dshow": cv.CAP_DSHOW,
}


def load_settings(settings_path):
    with open(settings_path, "r", encoding="utf-8") as file:
        settings = yaml.safe_load(file)

    required_keys = ["c0", "c1", "frame_width", "frame_height", "view_resize"]
    missing_keys = [key for key in required_keys if key not in settings]
    if missing_keys:
        missing = ", ".join(missing_keys)
        raise KeyError(f"Faltan claves en {settings_path}: {missing}")

    return settings


def open_camera(device_id, width, height, backend_name):
    backend = BACKENDS[backend_name]
    cap = cv.VideoCapture(device_id, backend) if backend is not None else cv.VideoCapture(device_id)

    cap.set(cv.CAP_PROP_FRAME_WIDTH, width)
    cap.set(cv.CAP_PROP_FRAME_HEIGHT, height)

    if not cap.isOpened():
        raise RuntimeError(f"No se pudo abrir la camara con id {device_id}")

    return cap


def draw_guides(frame, label, show_grid):
    height, width = frame.shape[:2]

    center_color = (0, 255, 0)
    grid_color = (90, 90, 90)
    marker_color = (0, 200, 255)

    if show_grid:
        for x in range(width // 10, width, width // 10):
            cv.line(frame, (x, 0), (x, height), grid_color, 1)
        for y in range(height // 10, height, height // 10):
            cv.line(frame, (0, y), (width, y), grid_color, 1)

    center_x = width // 2
    center_y = height // 2

    cv.line(frame, (0, center_y), (width, center_y), center_color, 2)
    cv.line(frame, (center_x, 0), (center_x, height), center_color, 2)

    quarter_y = height // 4
    three_quarter_y = (height * 3) // 4
    cv.line(frame, (0, quarter_y), (width, quarter_y), marker_color, 1)
    cv.line(frame, (0, three_quarter_y), (width, three_quarter_y), marker_color, 1)

    cv.putText(frame, label, (20, 35), cv.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
    cv.putText(
        frame,
        "Alinea horizonte, bordes verticales y un objeto lejano al centro",
        (20, height - 20),
        cv.FONT_HERSHEY_SIMPLEX,
        0.6,
        (255, 255, 255),
        1,
    )

    return frame


def resize_for_view(frame, view_resize):
    if view_resize <= 1:
        return frame

    return cv.resize(frame, None, fx=1 / view_resize, fy=1 / view_resize)


def build_canvas(frame0, frame1):
    separator = np.full((frame0.shape[0], 12, 3), 30, dtype=np.uint8)
    return np.hstack([frame0, separator, frame1])


def save_snapshot(image, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filepath = os.path.join(output_dir, f"preview_{timestamp}.png")
    cv.imwrite(filepath, image)
    print(f"Captura guardada en: {filepath}")


def main():
    parser = argparse.ArgumentParser(
        description="Vista previa para abrir dos camaras a la vez y alinearlas antes de calibrar."
    )
    parser.add_argument(
        "--settings",
        default="calibration_settings.yaml",
        help="Ruta al archivo calibration_settings.yaml",
    )
    parser.add_argument("--c0", type=int, help="Sobrescribe el id de la camara 0")
    parser.add_argument("--c1", type=int, help="Sobrescribe el id de la camara 1")
    parser.add_argument(
        "--backend",
        choices=sorted(BACKENDS.keys()),
        default="msmf",
        help="Backend de captura OpenCV para Windows. Usa auto si MSMF falla.",
    )
    parser.add_argument(
        "--mirror",
        action="store_true",
        help="Muestra ambas camaras espejadas horizontalmente",
    )
    args = parser.parse_args()

    settings = load_settings(args.settings)
    c0 = settings["c0"] if args.c0 is None else args.c0
    c1 = settings["c1"] if args.c1 is None else args.c1
    frame_width = int(settings["frame_width"])
    frame_height = int(settings["frame_height"])
    view_resize = max(1, int(settings.get("view_resize", 1)))

    cap0 = open_camera(c0, frame_width, frame_height, args.backend)
    cap1 = open_camera(c1, frame_width, frame_height, args.backend)

    show_grid = True
    mirror = args.mirror

    print(f"Abriendo camaras c0={c0} y c1={c1} con backend={args.backend}")
    print("Controles: q o ESC salir | g mostrar/ocultar grilla | m espejo | espacio guardar captura")

    try:
        while True:
            ok0, frame0 = cap0.read()
            ok1, frame1 = cap1.read()

            if not ok0 or not ok1:
                raise RuntimeError("Error leyendo una de las camaras.")

            if mirror:
                frame0 = cv.flip(frame0, 1)
                frame1 = cv.flip(frame1, 1)

            frame0 = draw_guides(frame0, f"cam0 id={c0}", show_grid)
            frame1 = draw_guides(frame1, f"cam1 id={c1}", show_grid)

            frame0 = resize_for_view(frame0, view_resize)
            frame1 = resize_for_view(frame1, view_resize)

            canvas = build_canvas(frame0, frame1)
            cv.putText(
                canvas,
                "Busca que ambas apunten recto: misma altura, mismo horizonte y sin converger",
                (20, 30),
                cv.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 255),
                2,
            )

            cv.imshow("Dual camera preview", canvas)
            key = cv.waitKey(1) & 0xFF

            if key in (27, ord("q")):
                break
            if key == ord("g"):
                show_grid = not show_grid
            if key == ord("m"):
                mirror = not mirror
            if key == 32:
                save_snapshot(canvas, "preview_captures")
    finally:
        cap0.release()
        cap1.release()
        cv.destroyAllWindows()


if __name__ == "__main__":
    main()
