import shutil
import tempfile
from urllib.parse import quote
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.requests import Request

from cleaner import CleaningOptions, clean_workbook


MAX_FILE_SIZE = 4 * 1024 * 1024
EXCEL_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

app = FastAPI(title="Excel Cleaner")
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")


def _friendly_error(status_code: int, message: str) -> HTTPException:
    return HTTPException(status_code=status_code, detail=message)


@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/clean")
async def clean(file: UploadFile = File(...)):
    filename = Path(file.filename or "").name
    if not filename.lower().endswith(".xlsx"):
        raise _friendly_error(400, "Please upload an .xlsx workbook.")

    work_dir = tempfile.mkdtemp(prefix="excel-cleaner-")
    input_path = Path(work_dir) / filename
    output_name = f"{input_path.stem}_cleaned.xlsx"
    output_path = Path(work_dir) / output_name

    try:
        content = await file.read()
        original_size = len(content)

        if original_size == 0:
            raise _friendly_error(400, "That file looks empty. Please choose another workbook.")

        if original_size > MAX_FILE_SIZE:
            raise _friendly_error(413, "This workbook is over 4MB. Please try a smaller file for now.")

        input_path.write_bytes(content)

        options = CleaningOptions(
            clean_excess_formatting=True,
            remove_metadata=True,
            optimize_package=True,
        )
        clean_workbook(input_path, output_path, options)

        cleaned_size = output_path.stat().st_size
        percent_saved = 0
        if original_size > 0:
            percent_saved = max(0, round((original_size - cleaned_size) / original_size * 100, 1))

        cleaned_bytes = output_path.read_bytes()
        encoded_name = quote(output_name)
        return Response(
            content=cleaned_bytes,
            media_type=EXCEL_MEDIA_TYPE,
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_name}",
                "X-Original-Size": str(original_size),
                "X-Cleaned-Size": str(cleaned_size),
                "X-Percent-Saved": str(percent_saved),
            },
        )
    except HTTPException:
        raise
    except Exception:
        raise _friendly_error(
            422,
            "We could not clean that workbook. Please make sure it is a valid .xlsx file and try again.",
        )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
