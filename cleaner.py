from dataclasses import dataclass
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.packaging.core import DocumentProperties


@dataclass(frozen=True)
class CleaningOptions:
    clean_excess_formatting: bool = True
    remove_metadata: bool = True
    optimize_package: bool = True


def clean_workbook(input_path: Path, output_path: Path, options: CleaningOptions) -> None:
    workbook = load_workbook(input_path)

    if options.clean_excess_formatting:
        for worksheet in workbook.worksheets:
            _remove_excess_formatting(worksheet)

    if options.remove_metadata:
        _remove_metadata(workbook)

    # Saving through openpyxl rewrites the XLSX zip package, which is the MVP
    # package optimization step.
    workbook.save(output_path)
    workbook.close()


def _remove_excess_formatting(worksheet) -> None:
    used_max_row = 1
    used_max_column = 1
    has_real_content = False

    for row in worksheet.iter_rows():
        for cell in row:
            if cell.value is not None:
                has_real_content = True
                used_max_row = max(used_max_row, cell.row)
                used_max_column = max(used_max_column, cell.column)

    if not has_real_content:
        used_max_row = 1
        used_max_column = 1

    for coordinate, cell in list(worksheet._cells.items()):
        row, column = coordinate
        if cell.value is None and (row > used_max_row or column > used_max_column):
            del worksheet._cells[coordinate]

    worksheet.calculate_dimension()


def _remove_metadata(workbook) -> None:
    workbook.properties = DocumentProperties()

    if hasattr(workbook, "custom_doc_props"):
        try:
            workbook.custom_doc_props.props = []
        except AttributeError:
            pass
