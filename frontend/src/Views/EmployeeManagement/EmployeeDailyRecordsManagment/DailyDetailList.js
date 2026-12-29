import React, { useState, useEffect } from "react";
import {
  Stack,
  Typography,
  Chip,
  IconButton,
  Box,
  Tooltip,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Grid,
  Button,
  TextField,
} from "@mui/material";

import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { DataGrid } from "@mui/x-data-grid";

import {
  updateemployeeDailyDetails,
  getEmployeeDetails,
  deleteEmployeeDailyDetails,
} from "../../../services/EmployeeManagementService/EmployeeDailyDetailService";

import { getAllemployeeDetails } from "../../../services/EmployeeManagementService/EmployeeDetailService";

import ErrorAlert from "../../../Components/Alert/ErrorAlert";

import AddCircleOutlineOutlinedIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PaidIcon from "@mui/icons-material/Paid";
import CancelIcon from "@mui/icons-material/Cancel";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

import { DatePicker } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";

const DailyDetailList = () => {
  /* =========================================================
     DATA STATES
  ========================================================= */

  const [details, setDetails] = useState([]);
  const [filteredDetails, setFilteredDetails] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /* =========================================================
     EMPLOYEE / FILTER STATES
  ========================================================= */

  const [employeeList, setEmployeeList] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");

  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  /* =========================================================
     UPDATE DIALOG STATES
  ========================================================= */

  const [openDialog, setOpenDialog] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const [inTime, setInTime] = useState("");
  const [outTime, setOutTime] = useState("");
  const [otHours, setOtHours] = useState("");
  const [advancePerDay, setAdvancePerDay] = useState("");
  const [rowAttendance, setRowAttendance] = useState(false);

  /* =========================================================
     DELETE DIALOG STATES
  ========================================================= */

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* =========================================================
     SNACKBAR
  ========================================================= */

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");

  /* =========================================================
     PAGINATION
  ========================================================= */

  const [currentPage, setCurrentPage] = useState(1);
  const [lastVisible, setLastVisible] = useState(null);
  const [firstVisible, setFirstVisible] = useState(null);

  const recordsPerPage = 10;

  /* =========================================================
     CURRENT USER
  ========================================================= */

  const { user } = useSelector((state) => state.auth);

  /* =========================================================
     CURRENT DATE
  ========================================================= */

  const currentDate = new Date();

  const year = currentDate.getFullYear();

  const month = ("0" + (currentDate.getMonth() + 1)).slice(-2);

  const day = ("0" + currentDate.getDate()).slice(-2);

  const formattedDate = `${year}-${month}-${day}`;

  /* =========================================================
     FORMAT DATE
  ========================================================= */

  const formatDate = (date) => {
    if (!date) return "";

    const offset = date.getTimezoneOffset() * 60000;

    const localDate = new Date(date.getTime() - offset);

    return localDate.toISOString().split("T")[0];
  };

  /* =========================================================
     GET RECORD DATE
  ========================================================= */

  const getRecordDate = (row) => {
    if (!row?.dateTime) return "-";

    if (row.dateTime?.seconds) {
      return formatDate(
        new Date(row.dateTime.seconds * 1000)
      );
    }

    if (typeof row.dateTime?.toDate === "function") {
      return formatDate(row.dateTime.toDate());
    }

    return "-";
  };

  /* =========================================================
     WORK TYPE
  ========================================================= */

  const getWorkType = (inTimeValue, outTimeValue) => {
    if (!inTimeValue || !outTimeValue) {
      return "-";
    }

    const inDateTime = new Date(
      `1970-01-01T${inTimeValue}`
    );

    const outDateTime = new Date(
      `1970-01-01T${outTimeValue}`
    );

    if (
      isNaN(inDateTime.getTime()) ||
      isNaN(outDateTime.getTime())
    ) {
      return "-";
    }

    if (outDateTime <= inDateTime) {
      return "-";
    }

    const totalMinutes =
      (outDateTime - inDateTime) / (1000 * 60);

    const workedHours = totalMinutes / 60;

    return workedHours < 9
      ? "Half Day"
      : "Full Day";
  };

  /* =========================================================
     CALCULATE OT HOURS
  ========================================================= */

  const calculateOTHours = (
    inTimeValue,
    outTimeValue
  ) => {
    if (!inTimeValue || !outTimeValue) {
      return "0.00";
    }

    const inDateTime = new Date(
      `1970-01-01T${inTimeValue}`
    );

    const outDateTime = new Date(
      `1970-01-01T${outTimeValue}`
    );

    if (
      isNaN(inDateTime.getTime()) ||
      isNaN(outDateTime.getTime())
    ) {
      return "0.00";
    }

    if (outDateTime <= inDateTime) {
      return "0.00";
    }

    const totalMinutes =
      (outDateTime - inDateTime) / (1000 * 60);

    const noon = new Date(
      "1970-01-01T12:00:00"
    );

    const afterNoonStart = new Date(
      "1970-01-01T12:01:00"
    );

    const afternoonEnd = new Date(
      "1970-01-01T16:59:00"
    );

    // Full day
    if (totalMinutes >= 540) {
      const otMinutes = totalMinutes - 540;

      const otHoursValue = Math.floor(
        otMinutes / 60
      );

      const otMinutesPart = Math.round(
        otMinutes % 60
      );

      return `${otHoursValue}.${otMinutesPart
        .toString()
        .padStart(2, "0")}`;
    }

    // Half day - before noon
    if (
      inDateTime < noon &&
      outDateTime >= afterNoonStart &&
      outDateTime <= afternoonEnd
    ) {
      const otMinutes = totalMinutes - 240;

      if (otMinutes <= 0) {
        return "0.00";
      }

      const otHoursValue = Math.floor(
        otMinutes / 60
      );

      const otMinutesPart = Math.round(
        otMinutes % 60
      );

      return `${otHoursValue}.${otMinutesPart
        .toString()
        .padStart(2, "0")}`;
    }

    // Afternoon shift
    if (inDateTime >= noon) {
      const otMinutes = totalMinutes - 240;

      if (otMinutes <= 0) {
        return "0.00";
      }

      const otHoursValue = Math.floor(
        otMinutes / 60
      );

      const otMinutesPart = Math.round(
        otMinutes % 60
      );

      return `${otHoursValue}.${otMinutesPart
        .toString()
        .padStart(2, "0")}`;
    }

    return "0.00";
  };

  /* =========================================================
     SEARCH / LOAD DATA
  ========================================================= */

  const handleSearch = async () => {
    const queryParams = {
      employeeName: selectedEmployee,
      fromDate: formatDate(fromDate),
      toDate: formatDate(toDate),
      pageSize: recordsPerPage,
    };

    try {
      setLoading(true);

      const data =
        await getEmployeeDetails(queryParams);

      setDetails(data.items);
      setFilteredDetails(data.items);

      setLastVisible(data.lastVisible);
      setFirstVisible(data.firstVisible);

      setCurrentPage(1);
    } catch (error) {
      console.error(
        "Error performing search:",
        error
      );

      setSnackbarMessage(
        "Failed to load employee daily details."
      );

      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     NEXT PAGE
  ========================================================= */

  const handleNextPage = async () => {
    try {
      setLoading(true);

      const data = await getEmployeeDetails({
        startAfterDoc: lastVisible,
        pageSize: recordsPerPage,
        employeeName: selectedEmployee,
        fromDate: formatDate(fromDate),
        toDate: formatDate(toDate),
      });

      setDetails(data.items);
      setFilteredDetails(data.items);

      setLastVisible(data.lastVisible);
      setFirstVisible(data.firstVisible);

      setCurrentPage((prev) => prev + 1);
    } catch (error) {
      console.error(
        "Error fetching next page:",
        error
      );

      setSnackbarMessage(
        "Failed to load next page."
      );

      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     PREVIOUS PAGE
  ========================================================= */

  const handlePreviousPage = async () => {
    try {
      setLoading(true);

      const data = await getEmployeeDetails({
        endBeforeDoc: firstVisible,
        pageSize: recordsPerPage,
        employeeName: selectedEmployee,
        fromDate: formatDate(fromDate),
        toDate: formatDate(toDate),
        isPrevious: true,
      });

      setDetails(data.items);
      setFilteredDetails(data.items);

      setLastVisible(data.lastVisible);
      setFirstVisible(data.firstVisible);

      setCurrentPage((prev) =>
        Math.max(prev - 1, 1)
      );
    } catch (error) {
      console.error(
        "Error fetching previous page:",
        error
      );

      setSnackbarMessage(
        "Failed to load previous page."
      );

      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     CHECK LAST PAGE
  ========================================================= */

  const isLastPage = () =>
    Array.isArray(details) &&
    details.length < recordsPerPage;

  /* =========================================================
     UPDATE SAVE
  ========================================================= */

  const handleUpdateSave = async () => {
    if (!selectedRow) return;

    try {
      const updateData = {
        inTime,
        outTime,
        isPresent: rowAttendance,

        otHours: calculateOTHours(
          inTime,
          outTime
        ),

        modifiedBy:
          user?.displayName || "Unknown",

        modifiedDate: formattedDate,

        advancePerDay,
      };

      await updateemployeeDailyDetails(
        selectedRow.id,
        updateData
      );

      const updatedDetails = details.map(
        (item) =>
          item.id === selectedRow.id
            ? {
                ...item,
                ...updateData,
              }
            : item
      );

      setDetails(updatedDetails);
      setFilteredDetails(updatedDetails);

      setOpenDialog(false);
      setSelectedRow(null);

      setSnackbarMessage(
        "Record updated successfully."
      );

      setSnackbarSeverity("success");
      setSnackbarOpen(true);
    } catch (error) {
      console.error(
        "Failed to update employeeDailyDetails:",
        error
      );

      setSnackbarMessage(
        "Failed to update record."
      );

      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };

  /* =========================================================
     OPEN DELETE CONFIRMATION
  ========================================================= */

  const handleOpenDeleteDialog = (row) => {
    setDeleteRow(row);
    setDeleteDialogOpen(true);
  };

  /* =========================================================
     CLOSE DELETE CONFIRMATION
  ========================================================= */

  const handleCloseDeleteDialog = () => {
    if (deleting) return;

    setDeleteDialogOpen(false);
    setDeleteRow(null);
  };

  /* =========================================================
     DELETE ONE RECORD
  ========================================================= */

  const handleDeleteRecord = async () => {
    if (!deleteRow?.id) return;

    try {
      setDeleting(true);

      await deleteEmployeeDailyDetails(
        deleteRow.id
      );

      /*
       * Remove the record immediately from
       * the current table.
       */
      setDetails((prevDetails) =>
        prevDetails.filter(
          (item) =>
            item.id !== deleteRow.id
        )
      );

      setFilteredDetails((prevDetails) =>
        prevDetails.filter(
          (item) =>
            item.id !== deleteRow.id
        )
      );

      setDeleteDialogOpen(false);
      setDeleteRow(null);

      setSnackbarMessage(
        "Record deleted successfully."
      );

      setSnackbarSeverity("success");
      setSnackbarOpen(true);
    } catch (error) {
      console.error(
        "Failed to delete employee daily record:",
        error
      );

      setSnackbarMessage(
        error?.message ||
          "Failed to delete record."
      );

      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setDeleting(false);
    }
  };

  /* =========================================================
     CLEAR DATE FILTERS
  ========================================================= */

  const clearDateFilters = () => {
    setFromDate(null);
    setToDate(null);
  };

  /* =========================================================
     TABLE COLUMNS
  ========================================================= */

  const columns = [
    {
      field: "dateTime",
      headerName: "Date",
      width: 120,

      renderCell: ({ row }) =>
        getRecordDate(row),
    },

    {
      field: "isPresent",
      headerName: "Present",
      width: 110,

      renderCell: ({ row }) => (
        <Chip
          label={
            row.isPresent
              ? "Present"
              : "Absent"
          }
          color={
            row.isPresent
              ? "success"
              : "error"
          }
          variant="outlined"
          sx={{
            fontWeight: "bold",
          }}
        />
      ),
    },

    {
      field: "workType",
      headerName: "Type",
      width: 120,
      sortable: false,

      renderCell: ({ row }) => {
        if (!row.isPresent) {
          return "-";
        }

        const type = getWorkType(
          row.inTime,
          row.outTime
        );

        const isFull =
          type === "Full Day";

        return (
          <Chip
            label={type}
            size="small"
            variant="outlined"
            sx={{
              fontWeight: "bold",

              borderColor: isFull
                ? "#66BB6A"
                : "#FFB74D",

              color: isFull
                ? "#1B5E20"
                : "#E65100",

              backgroundColor: isFull
                ? "#C8E6C9"
                : "#FFE0B2",
            }}
          />
        );
      },
    },

    {
      field: "inTime",
      headerName: "In Time",
      width: 120,
    },

    {
      field: "outTime",
      headerName: "Out Time",
      width: 120,
    },

    {
      field: "otHours",
      headerName: "OT Hours",
      width: 120,
    },

    {
      field: "advancePerDay",
      headerName: "Advance (RS:)",
      width: 130,

      renderCell: ({ row }) =>
        `${row.advancePerDay ?? 0}.00`,
    },

    {
      field: "eid_name",
      headerName: "Employee",
      width: 150,
    },

    {
      field: "isPaid",
      headerName: "Payment Status",
      width: 150,

      renderCell: ({ row }) => (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
            width: "100%",
            padding: "15px 10px",
          }}
        >
          {row.isPaid ? (
            <>
              <PaidIcon
                color="success"
                fontSize="small"
              />

              <Typography
                variant="body2"
                sx={{
                  color: "green",
                  fontWeight: "bold",
                }}
              >
                Paid
              </Typography>
            </>
          ) : (
            <>
              <CancelIcon
                color="error"
                fontSize="small"
              />

              <Typography
                variant="body2"
                sx={{
                  color: "red",
                  fontWeight: "bold",
                }}
              >
                Not Paid
              </Typography>
            </>
          )}
        </Box>
      ),
    },

    {
      field: "actions",
      headerName: "Actions",
      width: 140,
      sortable: false,
      filterable: false,

      renderCell: ({ row }) => (
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{
            height: "100%",
          }}
        >
          {/* UPDATE BUTTON */}

          <Tooltip
            title={
              row.isPaid
                ? "Paid records cannot be updated"
                : "Update"
            }
          >
            <span>
              <IconButton
                onClick={() => {
                  if (!row.isPaid) {
                    setSelectedRow(row);

                    setInTime(
                      row.inTime || ""
                    );

                    setOutTime(
                      row.outTime || ""
                    );

                    setOtHours(
                      row.otHours || "0.00"
                    );

                    setAdvancePerDay(
                      row.advancePerDay ?? ""
                    );

                    setRowAttendance(
                      Boolean(row.isPresent)
                    );

                    setOpenDialog(true);
                  }
                }}
                color="info"
                size="small"
                disabled={row.isPaid}
                sx={{
                  backgroundColor:
                    "#E3F2FD",

                  "&:hover": {
                    backgroundColor:
                      "#BBDEFB",
                  },
                }}
              >
                <VisibilityIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          {/* DELETE BUTTON */}

          <Tooltip title="Delete record">
            <IconButton
              onClick={() =>
                handleOpenDeleteDialog(row)
              }
              color="error"
              size="small"
              sx={{
                backgroundColor:
                  "#FFEBEE",

                "&:hover": {
                  backgroundColor:
                    "#FFCDD2",
                },
              }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },

    {
      field: "createdDate",
      headerName: "Created By",
      width: 120,
    },
  ];

  /* =========================================================
     LOAD EMPLOYEES
  ========================================================= */

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data =
          await getAllemployeeDetails();

        if (Array.isArray(data)) {
          setEmployeeList(data);
        } else {
          throw new Error(
            "Invalid employee data format"
          );
        }
      } catch (error) {
        console.error(
          "Error fetching employees:",
          error
        );

        setError(error);
      }
    };

    fetchEmployees();
  }, []);

  /* =========================================================
     DATE FILTER EFFECT
  ========================================================= */

  useEffect(() => {
    if (fromDate && toDate) {
      handleSearch();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  /* =========================================================
     EMPLOYEE FILTER EFFECT
  ========================================================= */

  useEffect(() => {
    handleSearch();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEmployee]);

  /* =========================================================
     CLEAR DATE FILTER EFFECT

     When both dates become null after clicking Clear,
     reload all records.
  ========================================================= */

  useEffect(() => {
    if (!fromDate && !toDate) {
      handleSearch();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  /* =========================================================
     ERROR VIEW
  ========================================================= */

  if (error) {
    return <ErrorAlert error={error} />;
  }

  /* =========================================================
     UI
  ========================================================= */

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
    >
      <Grid
        container
        spacing={2}
        p={2}
      >
        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

        <Grid item xs={12}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              variant="h6"
              fontWeight="bold"
              color="primary"
            >
              Daily Employee Details
            </Typography>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
            >
              <IconButton
                sx={{
                  width: "45px",
                  height: "45px",

                  border:
                    "1px solid rgba(0, 0, 0, 0.12)",

                  borderRadius: 1,

                  bgcolor:
                    "background.paper",

                  padding: "5px 15px",
                }}
              >
                <CalendarMonthIcon
                  fontSize="medium"
                  color="primary"
                />
              </IconButton>

              <Button
                variant="contained"
                startIcon={
                  <AddCircleOutlineOutlinedIcon />
                }
                component={Link}
                to="/employee/daily/add"
                sx={{
                  padding: "5px 15px",
                  height: "45px",
                }}
              >
                New
              </Button>
            </Stack>
          </Stack>
        </Grid>

        {/* =====================================================
            FILTER SECTION
        ===================================================== */}

        <Grid item xs={12}>
          <Stack
            p={2}
            direction={{
              xs: "column",
              md: "row",
            }}
            spacing={2}
            alignItems={{
              xs: "stretch",
              md: "center",
            }}
            justifyContent="space-between"
            sx={{
              bgcolor:
                "background.default",

              borderRadius: 1,

              border:
                "1px solid rgba(0, 0, 0, 0.12)",
            }}
          >
            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              spacing={2}
            >
              <DatePicker
                label="From Date"
                value={fromDate}
                onChange={(date) =>
                  setFromDate(date)
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                  />
                )}
              />

              <DatePicker
                label="To Date"
                value={toDate}
                onChange={(date) =>
                  setToDate(date)
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                  />
                )}
              />

              <Button
                variant="outlined"
                onClick={clearDateFilters}
              >
                Clear
              </Button>
            </Stack>

            <Select
              size="small"
              displayEmpty
              value={selectedEmployee}
              onChange={(event) =>
                setSelectedEmployee(
                  event.target.value
                )
              }
              sx={{
                minWidth: 200,
              }}
            >
              <MenuItem value="">
                <em>All Employees</em>
              </MenuItem>

              {employeeList.map((emp) => (
                <MenuItem
                  key={emp.id}
                  value={emp.firstName}
                >
                  {emp.firstName}
                </MenuItem>
              ))}
            </Select>
          </Stack>
        </Grid>

        {/* =====================================================
            TABLE
        ===================================================== */}

        <Grid item xs={12}>
          <DataGrid
            autoHeight
            sx={{
              bgcolor:
                "background.default",

              "& .MuiDataGrid-row": {
                transition: "all 0.3s",
              },

              "& .different-date": {
                marginTop: "20px",
              },
            }}
            loading={loading}
            rows={filteredDetails}
            columns={columns}
            hideFooterPagination
            disableRowSelectionOnClick
            getRowClassName={(params) => {
              const index =
                filteredDetails.findIndex(
                  (row) =>
                    row.id === params.id
                );

              if (index > 0) {
                const currentRowDate =
                  getRecordDate(
                    filteredDetails[index]
                  );

                const previousRowDate =
                  getRecordDate(
                    filteredDetails[index - 1]
                  );

                if (
                  currentRowDate !==
                  previousRowDate
                ) {
                  return "different-date";
                }
              }

              return "";
            }}
          />
        </Grid>

        {/* =====================================================
            PAGINATION
        ===================================================== */}

        <Grid item xs={12}>
          <Box
            sx={{
              display: "flex",
              justifyContent:
                "space-between",
              alignItems: "center",
              padding: "10px 0",
            }}
          >
            <Button
              variant="outlined"
              onClick={
                handlePreviousPage
              }
              disabled={
                loading ||
                currentPage <= 1
              }
            >
              Previous
            </Button>

            <Typography variant="body1">
              Page {currentPage}
            </Typography>

            <Button
              variant="outlined"
              onClick={handleNextPage}
              disabled={
                !lastVisible ||
                loading ||
                isLastPage()
              }
            >
              Next
            </Button>
          </Box>
        </Grid>
      </Grid>

      {/* =======================================================
          UPDATE DIALOG
      ======================================================= */}

      <Dialog
        open={openDialog}
        onClose={() =>
          setOpenDialog(false)
        }
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Update Daily Record
        </DialogTitle>

        <DialogContent dividers>
          {selectedRow && (
            <Box
              display="flex"
              flexDirection="column"
              gap={2}
              mt={1}
            >
              <Typography>
                <strong>Date:</strong>{" "}
                {getRecordDate(
                  selectedRow
                )}
              </Typography>

              <Typography>
                <strong>
                  Employee:
                </strong>{" "}
                {selectedRow.eid_name}
              </Typography>

              <TextField
                label="In Time"
                value={inTime}
                onChange={(event) => {
                  const value =
                    event.target.value;

                  setInTime(value);

                  setOtHours(
                    calculateOTHours(
                      value,
                      outTime
                    )
                  );
                }}
                fullWidth
              />

              <TextField
                label="Out Time"
                value={outTime}
                onChange={(event) => {
                  const value =
                    event.target.value;

                  setOutTime(value);

                  setOtHours(
                    calculateOTHours(
                      inTime,
                      value
                    )
                  );
                }}
                fullWidth
              />

              <TextField
                label="OT Hours"
                value={otHours}
                disabled
                fullWidth
              />

              <TextField
                label="Work Type"
                value={
                  rowAttendance
                    ? getWorkType(
                        inTime,
                        outTime
                      )
                    : "-"
                }
                disabled
                fullWidth
              />

              <TextField
                label="Advance"
                value={advancePerDay}
                onChange={(event) =>
                  setAdvancePerDay(
                    event.target.value
                  )
                }
                fullWidth
              />

              <TextField
                label="Attendance"
                value={
                  rowAttendance
                    ? "Present"
                    : "Absent"
                }
                onChange={(event) =>
                  setRowAttendance(
                    event.target.value ===
                      "Present"
                  )
                }
                select
                fullWidth
              >
                <MenuItem value="Present">
                  Present
                </MenuItem>

                <MenuItem value="Absent">
                  Absent
                </MenuItem>
              </TextField>
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setOpenDialog(false);
              setSelectedRow(null);
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            sx={{
              color: "#9C6B3D",
            }}
            onClick={
              handleUpdateSave
            }
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* =======================================================
          DELETE CONFIRMATION DIALOG
      ======================================================= */}

      <Dialog
        open={deleteDialogOpen}
        onClose={
          handleCloseDeleteDialog
        }
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle
          sx={{
            color: "error.main",
            fontWeight: "bold",
          }}
        >
          Delete Daily Record
        </DialogTitle>

        <DialogContent dividers>
          {deleteRow && (
            <Box>
              <Typography
                sx={{
                  mb: 2,
                }}
              >
                Are you sure you want to
                delete this record?
              </Typography>

              <Box
                sx={{
                  p: 2,

                  border:
                    "1px solid rgba(0,0,0,0.12)",

                  borderRadius: 1,

                  bgcolor:
                    "background.default",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    mb: 1,
                  }}
                >
                  <strong>
                    Employee:
                  </strong>{" "}
                  {deleteRow.eid_name}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    mb: 1,
                  }}
                >
                  <strong>
                    Date:
                  </strong>{" "}
                  {getRecordDate(
                    deleteRow
                  )}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    mb: 1,
                  }}
                >
                  <strong>
                    Attendance:
                  </strong>{" "}
                  {deleteRow.isPresent
                    ? "Present"
                    : "Absent"}
                </Typography>

                <Typography variant="body2">
                  <strong>
                    Payment Status:
                  </strong>{" "}
                  {deleteRow.isPaid
                    ? "Paid"
                    : "Not Paid"}
                </Typography>
              </Box>

              <Alert
                severity="warning"
                sx={{
                  mt: 2,
                }}
              >
                This action cannot be
                undone.
              </Alert>
            </Box>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={
              handleCloseDeleteDialog
            }
            disabled={deleting}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            startIcon={
              <DeleteOutlineIcon />
            }
            onClick={
              handleDeleteRecord
            }
            disabled={deleting}
          >
            {deleting
              ? "Deleting..."
              : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* =======================================================
          SNACKBAR
      ======================================================= */}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() =>
          setSnackbarOpen(false)
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "center",
        }}
      >
        <Alert
          onClose={() =>
            setSnackbarOpen(false)
          }
          severity={
            snackbarSeverity
          }
          variant="filled"
          sx={{
            width: "100%",
          }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </LocalizationProvider>
  );
};

export default DailyDetailList;