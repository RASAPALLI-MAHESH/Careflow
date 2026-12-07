import React, { useEffect, useState } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavHeading,
  SideNavSection,
  SideNavItem,
} from "@astryxdesign/core/SideNav";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Table } from "@astryxdesign/core/Table";
import { List, ListItem } from "@astryxdesign/core/List";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Banner } from "@astryxdesign/core/Banner";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Section } from "@astryxdesign/core/Section";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { api } from "./api.js";
import { modules, statuses, label, money } from "./records.js";

function ConnectionStatus() {
  const [state, setState] = useState({
    online: false,
    label: "Checking connection",
  });
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const response = await fetch("/health", {
          signal: AbortSignal.timeout(5000),
        });
        const health = await response.json();
        if (!response.ok || health.status !== "ok") throw Error("Unavailable");
        if (active)
          setState({
            online: true,
            label: `System online · ${health.version}`,
          });
      } catch {
        if (active)
          setState({ online: false, label: "Connection unavailable" });
      }
    }
    check();
    const timer = setInterval(check, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <StatusDot
      variant={state.online ? "success" : "warning"}
      label={state.label}
    />
  );
}

function Login({ onLogin, message }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api("login", {
        method: "POST",
        data: { username, password },
      });
      onLogin(result.token);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AppShell
      topNav={
        <TopNav
          heading={
            <TopNavHeading
              heading="CareFlow"
              subheading="Hospital operations"
            />
          }
          endContent={<ConnectionStatus />}
        />
      }
    >
      <VStack
        minHeight="80dvh"
        padding={6}
        align="center"
        justify="center"
        gap={6}
      >
        <VStack width="100%" maxWidth={440} gap={4}>
          <Heading level={1}>Welcome back.</Heading>
          <Text color="secondary">
            Sign in to manage your hospital's everyday care.
          </Text>
          <Card>
            <form onSubmit={submit}>
              <VStack gap={4}>
                <TextInput
                  label="Username"
                  value={username}
                  onChange={setUsername}
                  autoComplete="username"
                  isRequired
                  isDisabled={busy}
                />
                <TextInput
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  isRequired
                  isDisabled={busy}
                />
                {(error || message) && (
                  <Banner status="error" title={error || message} />
                )}
                <Button
                  type="submit"
                  label="Sign in"
                  variant="primary"
                  width="100%"
                  isLoading={busy}
                  isDisabled={!username || !password}
                />
              </VStack>
            </form>
          </Card>
          <Text color="secondary">
            Academic demo · admin / demo1234. Use the configured credentials if
            they have been changed.
          </Text>
          <Text color="secondary">Fictional records only.</Text>
        </VStack>
      </VStack>
    </AppShell>
  );
}

function RecordTable({ module, rows, onEdit, onDelete }) {
  const isCompact = useMediaQuery("(width < 48rem)");
  if (isCompact) {
    if (!rows.length)
      return (
        <EmptyState
          title="No records to show"
          description="Add a record or change your search and filters."
          isCompact
        />
      );
    const primaryField = modules[module].fields[0];
    return (
      <List hasDividers>
        {rows.map((row) => (
          <ListItem
            key={row.id}
            label={row[primaryField]}
            description={
              <VStack gap={2}>
                {modules[module].fields.slice(1).map((field) => (
                  <Text key={field} color="secondary">
                    {label(field)} ·{" "}
                    {field === "amount" ? money(row[field]) : row[field]}
                  </Text>
                ))}
                {onEdit && (
                  <HStack gap={2}>
                    <Button
                      label="Edit"
                      variant="secondary"
                      size="sm"
                      onClick={() => onEdit(row)}
                    />
                    <Button
                      label="Delete"
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(row)}
                    />
                  </HStack>
                )}
              </VStack>
            }
          />
        ))}
      </List>
    );
  }
  const columns = modules[module].fields.map((field) => ({
    key: field,
    header: label(field),
    renderCell: (row) => (field === "amount" ? money(row[field]) : row[field]),
  }));
  if (onEdit)
    columns.push({
      key: "actions",
      header: "Actions",
      renderCell: (row) => (
        <HStack gap={1}>
          <Button
            label="Edit"
            size="sm"
            variant="ghost"
            onClick={() => onEdit(row)}
          />
          <Button
            label="Delete"
            size="sm"
            variant="ghost"
            onClick={() => onDelete(row)}
          />
        </HStack>
      ),
    });
  return (
    <Table
      data={rows}
      columns={columns}
      idKey="id"
      hasHover
      textOverflow="wrap"
      emptyState={
        <EmptyState
          title="No records to show"
          description="Add a record or change your search and filters."
          isCompact
        />
      }
    />
  );
}

function Overview({ data, navigate, create }) {
  const appointments = data.appointments;
  const paid = data.bills
    .filter((bill) => bill.status === "Paid")
    .reduce((sum, bill) => sum + Number(bill.amount), 0);
  const pending = data.bills
    .filter((bill) => bill.status === "Pending")
    .reduce((sum, bill) => sum + Number(bill.amount), 0);
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 180, max: 4 }} gap={6}>
        {Object.entries(modules).map(([key, module]) => (
          <VStack gap={2} key={key}>
            <Text color="secondary">{module.title}</Text>
            <Heading level={2}>{data[key].length}</Heading>
            <Button
              label={`View ${module.title.toLowerCase()}`}
              variant="ghost"
              size="sm"
              onClick={() => navigate(key)}
            />
          </VStack>
        ))}
      </Grid>
      <Divider />
      <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
        <VStack gap={4}>
          <Heading level={2}>Visit status</Heading>
          <Table
            data={statuses("appointments").map((status) => ({
              status,
              count: appointments.filter((record) => record.status === status)
                .length,
            }))}
            columns={[
              { key: "status", header: "Status" },
              { key: "count", header: "Appointments" },
            ]}
            idKey="status"
          />
        </VStack>
        <VStack gap={4}>
          <Heading level={2}>Payments</Heading>
          <HStack justify="between" gap={4}>
            <Text color="secondary">Collected</Text>
            <Text weight="semibold" hasTabularNumbers>
              {money(paid)}
            </Text>
          </HStack>
          <HStack justify="between" gap={4}>
            <Text color="secondary">Outstanding</Text>
            <Text weight="semibold" hasTabularNumbers>
              {money(pending)}
            </Text>
          </HStack>
          <Divider />
          <Heading level={3}>Quick actions</Heading>
          <HStack gap={2} wrap="wrap">
            <Button
              label="Register patient"
              variant="secondary"
              onClick={() => create("patients")}
            />
            <Button
              label="Add doctor"
              variant="secondary"
              onClick={() => create("doctors")}
            />
            <Button
              label="Create bill"
              variant="secondary"
              onClick={() => create("bills")}
            />
          </HStack>
        </VStack>
      </Grid>
      <VStack gap={4}>
        <HStack justify="between" gap={4} wrap="wrap">
          <Heading level={2}>Recent appointments</Heading>
          <Button
            label="View all appointments"
            variant="ghost"
            onClick={() => navigate("appointments")}
          />
        </HStack>
        <RecordTable module="appointments" rows={appointments.slice(0, 5)} />
      </VStack>
    </VStack>
  );
}

function Records({ module, rows, onEdit, onDelete }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const filtered = rows.filter(
    (row) =>
      (status === "all" || row.status === status) &&
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      ),
  );
  return (
    <VStack gap={4}>
      <HStack justify="between" gap={4} wrap="wrap">
        <HStack gap={3} wrap="wrap">
          <TextInput
            label={`Search ${modules[module].title.toLowerCase()}`}
            type="search"
            value={search}
            onChange={setSearch}
            hasClear
          />
          {modules[module].fields.includes("status") && (
            <Selector
              label="Status"
              value={status}
              onChange={setStatus}
              options={["all", ...statuses(module)].map((value) => ({
                value,
                label: value === "all" ? "All statuses" : value,
              }))}
            />
          )}
        </HStack>
        <Text color="secondary">
          {filtered.length} of {rows.length} records
        </Text>
      </HStack>
      <RecordTable
        module={module}
        rows={filtered}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </VStack>
  );
}

function RecordEditor({
  module,
  record,
  token,
  onClose,
  onSaved,
  onUnauthorized,
}) {
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(
      modules[module].fields.map((field) => [
        field,
        record?.[field] ?? (field === "status" ? statuses(module)[0] : ""),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (field) => (value) =>
    setDraft((previous) => ({ ...previous, [field]: value ?? "" }));
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (Object.values(draft).some((value) => String(value).trim() === "")) {
      setError("Complete all fields before saving.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(module + (record ? "/" + record.id : ""), {
        token,
        method: record ? "PUT" : "POST",
        data: draft,
      });
      onSaved("Record saved successfully.");
    } catch (failure) {
      if (failure.status === 401) onUnauthorized();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      purpose="form"
      width="min(100%, 32rem)"
    >
      <VStack gap={4}>
        <DialogHeader
          title={`${record ? "Edit" : "Add"} ${modules[module].singular}`}
          onOpenChange={busy ? undefined : onClose}
        />
        <form onSubmit={submit}>
          <VStack gap={4}>
            {modules[module].fields.map((field) => {
              const common = {
                key: field,
                label: label(field),
                isRequired: true,
                isDisabled: busy,
              };
              if (field === "status")
                return (
                  <Selector
                    {...common}
                    value={draft[field]}
                    onChange={update(field)}
                    options={statuses(module).map((value) => ({
                      value,
                      label: value,
                    }))}
                  />
                );
              if (field === "date")
                return (
                  <DateInput
                    {...common}
                    value={draft[field] || undefined}
                    onChange={update(field)}
                  />
                );
              if (field === "age" || field === "amount")
                return (
                  <NumberInput
                    {...common}
                    value={draft[field] === "" ? null : Number(draft[field])}
                    onChange={update(field)}
                    min={0}
                    max={field === "age" ? 130 : 100000000}
                    step={field === "age" ? 1 : 0.01}
                    isIntegerOnly={field === "age"}
                  />
                );
              return (
                <TextInput
                  {...common}
                  type={field === "phone" ? "tel" : "text"}
                  value={draft[field]}
                  onChange={update(field)}
                />
              );
            })}
            {error && <Banner status="error" title={error} />}
            <HStack justify="end" gap={2}>
              <Button
                label="Cancel"
                variant="secondary"
                isDisabled={busy}
                onClick={onClose}
              />
              <Button
                label="Save record"
                type="submit"
                variant="primary"
                isLoading={busy}
              />
            </HStack>
          </VStack>
        </form>
      </VStack>
    </Dialog>
  );
}

function DeleteRecord({
  module,
  record,
  token,
  onClose,
  onSaved,
  onUnauthorized,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await api(`${module}/${record.id}`, { token, method: "DELETE" });
      onSaved("Record deleted.");
    } catch (failure) {
      if (failure.status === 401) onUnauthorized();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      isOpen
      purpose="required"
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <VStack gap={4}>
        <DialogHeader title={`Delete ${modules[module].singular}?`} />
        <Text>
          This will permanently delete the record for{" "}
          {record.name || record.patient}.
        </Text>
        {error && <Banner status="error" title={error} />}
        <HStack justify="end" gap={2}>
          <Button
            label="Keep record"
            variant="secondary"
            onClick={onClose}
            isDisabled={busy}
          />
          <Button
            label="Delete record"
            variant="destructive"
            onClick={remove}
            isLoading={busy}
          />
        </HStack>
      </VStack>
    </Dialog>
  );
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("token"));
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [editor, setEditor] = useState(null);
  const [deletion, setDeletion] = useState(null);

  function signOut(reason = "") {
    sessionStorage.removeItem("token");
    setToken(null);
    setData(null);
    setEditor(null);
    setDeletion(null);
    setMessage(reason);
  }
  function login(nextToken) {
    sessionStorage.setItem("token", nextToken);
    setToken(nextToken);
    setPage("dashboard");
    setMessage("");
  }
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    setLoading(true);
    setError("");
    Promise.all(
      Object.keys(modules).map(async (module) => [
        module,
        await api(module, { token, signal: controller.signal }),
      ]),
    )
      .then((entries) => {
        if (!controller.signal.aborted) setData(Object.fromEntries(entries));
      })
      .catch((failure) => {
        if (!active) return;
        if (controller.signal.aborted) {
          setError("The request timed out. Try refreshing the records.");
          return;
        }
        if (failure.status === 401)
          signOut("Your session has expired. Sign in again.");
        else setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
        clearTimeout(timeout);
      });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [token, refresh]);

  function navigate(nextPage) {
    setPage(nextPage);
    setMessage("");
  }
  function create(module) {
    navigate(module);
    setEditor({ module, record: null });
  }
  function saved(text) {
    setEditor(null);
    setDeletion(null);
    setMessage(text);
    setRefresh((value) => value + 1);
  }
  async function logout() {
    try {
      await api("logout", { token, method: "POST" });
      signOut();
    } catch (failure) {
      setError(failure.message + " Try signing out again.");
    }
  }

  if (!token) return <Login onLogin={login} message={message} />;
  const title = page === "dashboard" ? "Overview" : modules[page].title;
  return (
    <AppShell
      variant="surface"
      contentPadding={6}
      topNav={
        <TopNav
          heading={
            <TopNavHeading
              heading="CareFlow"
              subheading="Hospital operations"
            />
          }
          endContent={<ConnectionStatus />}
        />
      }
      sideNav={
        <SideNav
          header={
            <SideNavHeading heading="Workspace" subheading="Administration" />
          }
          footer={
            <VStack gap={3} padding={4}>
              <Text color="secondary">
                Academic workspace. Fictional records only.
              </Text>
              <Button label="Sign out" variant="secondary" onClick={logout} />
            </VStack>
          }
        >
          <SideNavSection title="Hospital" isHeaderHidden>
            <SideNavItem
              label="Overview"
              isSelected={page === "dashboard"}
              onClick={() => navigate("dashboard")}
            />
            {Object.entries(modules).map(([key, module]) => (
              <SideNavItem
                key={key}
                label={module.title}
                isSelected={page === key}
                onClick={() => navigate(key)}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      <VStack gap={6}>
        <HStack justify="between" gap={4} wrap="wrap">
          <VStack gap={2}>
            <Heading level={1}>{title}</Heading>
            <Text color="secondary">
              {page === "dashboard"
                ? "A clear view of your hospital’s daily operations."
                : modules[page].description}
            </Text>
          </VStack>
          <HStack gap={2} wrap="wrap">
            <Button
              label="Refresh"
              variant="secondary"
              isDisabled={loading}
              onClick={() => setRefresh((value) => value + 1)}
            />
            <Button
              label={
                page === "dashboard"
                  ? "New appointment"
                  : `Add ${modules[page].singular}`
              }
              variant="primary"
              onClick={() =>
                create(page === "dashboard" ? "appointments" : page)
              }
            />
          </HStack>
        </HStack>
        {message && (
          <Banner
            status="success"
            title={message}
            isDismissable
            onDismiss={() => setMessage("")}
          />
        )}
        {error && (
          <Banner
            status="error"
            title={error}
            endContent={
              <Button
                label="Try again"
                variant="secondary"
                onClick={() => setRefresh((value) => value + 1)}
              />
            }
          />
        )}
        {loading ? (
          <Section>
            <HStack gap={3}>
              <Spinner label="Loading records" />
              <Text>Loading hospital records…</Text>
            </HStack>
          </Section>
        ) : (
          data &&
          !error &&
          (page === "dashboard" ? (
            <Overview data={data} navigate={navigate} create={create} />
          ) : (
            <Records
              key={page}
              module={page}
              rows={data[page]}
              onEdit={(record) => setEditor({ module: page, record })}
              onDelete={(record) => setDeletion({ module: page, record })}
            />
          ))
        )}
        <Text color="secondary">
          CareFlow · Hospital management · DevOps laboratory
        </Text>
      </VStack>
      {editor && (
        <RecordEditor
          {...editor}
          token={token}
          onClose={() => setEditor(null)}
          onSaved={saved}
          onUnauthorized={() =>
            signOut("Your session has expired. Sign in again.")
          }
        />
      )}
      {deletion && (
        <DeleteRecord
          {...deletion}
          token={token}
          onClose={() => setDeletion(null)}
          onSaved={saved}
          onUnauthorized={() =>
            signOut("Your session has expired. Sign in again.")
          }
        />
      )}
    </AppShell>
  );
}
