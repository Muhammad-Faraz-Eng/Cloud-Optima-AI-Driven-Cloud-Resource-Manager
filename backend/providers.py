"""Central provider registry — connection state, credentials, instances, metrics."""
import threading
import random
from collections import deque
from datetime import datetime

_lock = threading.RLock()

DEMO_AWS_INSTANCES = [
    {"id": "i-demo001", "name": "web-server-prod", "type": "t3.medium", "state": "running", "az": "us-east-1a", "public_ip": "54.23.11.9"},
    {"id": "i-demo002", "name": "api-gateway",     "type": "c5.large",  "state": "running", "az": "us-east-1b", "public_ip": "52.90.44.2"},
    {"id": "i-demo003", "name": "db-replica",      "type": "r5.large",  "state": "running", "az": "us-east-1c", "public_ip": None},
    {"id": "i-demo004", "name": "batch-worker",    "type": "t3.small",  "state": "stopped", "az": "us-east-1a", "public_ip": None},
]

DEMO_AZURE_INSTANCES = [
    {"id": "/subscriptions/demo/resourceGroups/demo-rg/providers/Microsoft.Compute/virtualMachines/frontend-vm", "name": "frontend-vm", "size": "Standard_B2s",    "state": "running", "location": "eastus",        "resource_group": "demo-rg"},
    {"id": "/subscriptions/demo/resourceGroups/demo-rg/providers/Microsoft.Compute/virtualMachines/backend-vm",  "name": "backend-vm",  "size": "Standard_D2s_v3", "state": "running", "location": "westeurope",    "resource_group": "demo-rg"},
    {"id": "/subscriptions/demo/resourceGroups/demo-rg/providers/Microsoft.Compute/virtualMachines/cache-vm",    "name": "cache-vm",    "size": "Standard_B1s",    "state": "running", "location": "eastus",        "resource_group": "demo-rg"},
    {"id": "/subscriptions/demo/resourceGroups/demo-rg/providers/Microsoft.Compute/virtualMachines/monitor-vm",  "name": "monitor-vm",  "size": "Standard_B1ms",   "state": "stopped", "location": "southeastasia", "resource_group": "demo-rg"},
]

_REGISTRY = {
    "aws": {
        "connected": False, "mode": None, "credentials": {},
        "account_id": None, "region": None, "instances": [],
        "metrics": {}, "last_error": None, "is_demo": False,
    },
    "azure": {
        "connected": False, "mode": None, "credentials": {},
        "subscription_id": None, "tenant_id": None, "instances": [],
        "metrics": {}, "last_error": None, "is_demo": False,
    },
    "onpremise": {
        "connected": True, "mode": "real",
        "metrics": deque(maxlen=60), "latest": None,
    },
}

_monitor_threads = {}


def get_all_status():
    with _lock:
        result = {}
        for name, p in _REGISTRY.items():
            entry = {"connected": p["connected"], "mode": p.get("mode"), "last_error": p.get("last_error")}
            if name == "aws":
                entry.update({
                    "account_id": p.get("account_id"), "region": p.get("region"),
                    "instance_count": len(p.get("instances", [])),
                    "running": sum(1 for i in p.get("instances", []) if i.get("state") == "running"),
                    "is_demo": p.get("is_demo", False),
                })
            elif name == "azure":
                entry.update({
                    "subscription_id": p.get("subscription_id"),
                    "instance_count": len(p.get("instances", [])),
                    "running": sum(1 for i in p.get("instances", []) if i.get("state") in ("running", "VM running")),
                    "is_demo": p.get("is_demo", False),
                })
            elif name == "onpremise":
                latest = p.get("latest") or {}
                entry.update({
                    "cpu_util": latest.get("cpu_util"),
                    "memory_util": latest.get("memory_util"),
                    "network_in": latest.get("network_in"),
                })
            result[name] = entry
        return result


def get_instances(provider):
    with _lock:
        p = _REGISTRY.get(provider, {})
        instances = [dict(i) for i in p.get("instances", [])]
        for inst in instances:
            key = inst.get("id") or inst.get("name")
            dq = p.get("metrics", {}).get(key)
            inst["latest_cpu"] = round(dq[-1]["cpu_util"], 1) if dq else None
        return instances


def get_metrics(provider, instance_id=None, limit=30):
    with _lock:
        p = _REGISTRY.get(provider, {})
        if provider == "onpremise":
            return list(p.get("metrics", []))[-limit:]
        metrics = p.get("metrics", {})
        if instance_id:
            return list(metrics.get(instance_id, deque()))[-limit:]
        # merge all instance metrics sorted by timestamp
        all_points = []
        for dq in metrics.values():
            all_points.extend(list(dq))
        all_points.sort(key=lambda x: x.get("timestamp", ""))
        return all_points[-limit:]


def append_metric(provider, key, point):
    with _lock:
        p = _REGISTRY.get(provider)
        if not p:
            return
        if provider == "onpremise":
            p["metrics"].append(point)
            p["latest"] = point
        else:
            if key not in p["metrics"]:
                p["metrics"][key] = deque(maxlen=60)
            p["metrics"][key].append(point)


def is_connected(provider):
    return _REGISTRY.get(provider, {}).get("connected", False)


# ── AWS ──────────────────────────────────────────────────────────────

def connect_aws_demo():
    with _lock:
        _REGISTRY["aws"].update({
            "connected": True, "mode": "demo", "credentials": {},
            "account_id": "123456789012", "region": "us-east-1",
            "instances": [dict(i) for i in DEMO_AWS_INSTANCES],
            "metrics": {i["id"]: deque(maxlen=60) for i in DEMO_AWS_INSTANCES},
            "last_error": None, "is_demo": True,
        })
    _start_monitor("aws")
    return {"connected": True, "mode": "demo", "account_id": "123456789012", "region": "us-east-1", "instance_count": len(DEMO_AWS_INSTANCES)}


def connect_aws(access_key_id, secret_access_key, region):
    try:
        import boto3
        sess = boto3.Session(aws_access_key_id=access_key_id, aws_secret_access_key=secret_access_key, region_name=region)
        account_id = sess.client('sts').get_caller_identity()["Account"]
        response = sess.client('ec2').describe_instances()
        instances = []
        for res in response.get('Reservations', []):
            for inst in res.get('Instances', []):
                name = next((t['Value'] for t in inst.get('Tags', []) if t['Key'] == 'Name'), inst['InstanceId'])
                instances.append({
                    "id": inst['InstanceId'], "name": name,
                    "type": inst['InstanceType'], "state": inst['State']['Name'],
                    "az": inst.get('Placement', {}).get('AvailabilityZone', region),
                    "public_ip": inst.get('PublicIpAddress'),
                })
        with _lock:
            _REGISTRY["aws"].update({
                "connected": True, "mode": "real",
                "credentials": {"access_key_id": access_key_id, "secret_access_key": secret_access_key, "region": region},
                "account_id": account_id, "region": region, "instances": instances,
                "metrics": {i["id"]: deque(maxlen=60) for i in instances},
                "last_error": None, "is_demo": False,
            })
        _start_monitor("aws")
        return {"connected": True, "mode": "real", "account_id": account_id, "region": region, "instance_count": len(instances)}
    except Exception as e:
        err = _aws_error(str(e))
        with _lock:
            _REGISTRY["aws"].update({"connected": False, "last_error": err})
        return {"connected": False, "error": err}


def disconnect_aws():
    _stop_monitor("aws")
    with _lock:
        _REGISTRY["aws"].update({
            "connected": False, "mode": None, "credentials": {},
            "account_id": None, "region": None, "instances": [],
            "metrics": {}, "last_error": None, "is_demo": False,
        })
    return {"success": True}


# ── Azure ─────────────────────────────────────────────────────────────

def connect_azure_demo():
    with _lock:
        _REGISTRY["azure"].update({
            "connected": True, "mode": "demo", "credentials": {},
            "subscription_id": "demo-0000-0000-0000-000000000000",
            "tenant_id": "demo-tenant-0000",
            "instances": [dict(i) for i in DEMO_AZURE_INSTANCES],
            "metrics": {i["name"]: deque(maxlen=60) for i in DEMO_AZURE_INSTANCES},
            "last_error": None, "is_demo": True,
        })
    _start_monitor("azure")
    return {"connected": True, "mode": "demo", "subscription_id": "demo-0000-0000-0000-000000000000", "vm_count": len(DEMO_AZURE_INSTANCES)}


def connect_azure(client_id, client_secret, tenant_id, subscription_id):
    try:
        from azure.identity import ClientSecretCredential
        from azure.mgmt.compute import ComputeManagementClient
        cred = ClientSecretCredential(tenant_id=tenant_id, client_id=client_id, client_secret=client_secret)
        compute = ComputeManagementClient(cred, subscription_id)
        vms = list(compute.virtual_machines.list_all())
        instances = [{
            "id": vm.id or vm.name, "name": vm.name,
            "size": vm.hardware_profile.vm_size if vm.hardware_profile else "unknown",
            "state": "running", "location": vm.location,
            "resource_group": vm.id.split('/resourceGroups/')[1].split('/')[0] if vm.id and '/resourceGroups/' in vm.id else "unknown",
        } for vm in vms]
        with _lock:
            _REGISTRY["azure"].update({
                "connected": True, "mode": "real",
                "credentials": {"client_id": client_id, "client_secret": client_secret, "tenant_id": tenant_id, "subscription_id": subscription_id},
                "subscription_id": subscription_id, "tenant_id": tenant_id,
                "instances": instances,
                "metrics": {i["name"]: deque(maxlen=60) for i in instances},
                "last_error": None, "is_demo": False,
            })
        _start_monitor("azure")
        return {"connected": True, "mode": "real", "subscription_id": subscription_id, "vm_count": len(instances)}
    except Exception as e:
        err = str(e)
        with _lock:
            _REGISTRY["azure"].update({"connected": False, "last_error": err})
        return {"connected": False, "error": err}


def disconnect_azure():
    _stop_monitor("azure")
    with _lock:
        _REGISTRY["azure"].update({
            "connected": False, "mode": None, "credentials": {},
            "subscription_id": None, "tenant_id": None, "instances": [],
            "metrics": {}, "last_error": None, "is_demo": False,
        })
    return {"success": True}


# ── Scaling ───────────────────────────────────────────────────────────

def scale_instance(provider, instance_id, action):
    p = _REGISTRY.get(provider, {})
    if not p.get("connected"):
        return {"success": False, "error": f"{provider} not connected"}

    if p.get("is_demo"):
        with _lock:
            for inst in p["instances"]:
                if inst.get("id") == instance_id or inst.get("name") == instance_id:
                    inst["state"] = "pending" if action in ("SCALE_UP", "START") else "stopping"
        return {"success": True, "action": action, "instance": instance_id, "demo": True}

    creds = p.get("credentials", {})
    if provider == "aws":
        try:
            import boto3
            sess = boto3.Session(aws_access_key_id=creds["access_key_id"], aws_secret_access_key=creds["secret_access_key"], region_name=creds.get("region", "us-east-1"))
            ec2 = sess.client('ec2')
            if action in ("SCALE_UP", "START"):
                ec2.start_instances(InstanceIds=[instance_id])
                with _lock:
                    for i in p["instances"]:
                        if i["id"] == instance_id: i["state"] = "pending"
            else:
                ec2.stop_instances(InstanceIds=[instance_id])
                with _lock:
                    for i in p["instances"]:
                        if i["id"] == instance_id: i["state"] = "stopping"
            return {"success": True, "action": action, "instance": instance_id}
        except Exception as e:
            return {"success": False, "error": str(e)}

    elif provider == "azure":
        try:
            from azure.identity import ClientSecretCredential
            from azure.mgmt.compute import ComputeManagementClient
            cred = ClientSecretCredential(tenant_id=creds["tenant_id"], client_id=creds["client_id"], client_secret=creds["client_secret"])
            compute = ComputeManagementClient(cred, creds["subscription_id"])
            rg = next((i["resource_group"] for i in p["instances"] if i.get("id") == instance_id or i.get("name") == instance_id), "default")
            vm_name = instance_id.split("/")[-1] if "/" in instance_id else instance_id
            if action in ("SCALE_UP", "START"):
                compute.virtual_machines.begin_start(rg, vm_name)
                with _lock:
                    for i in p["instances"]:
                        if i["id"] == instance_id: i["state"] = "running"
            else:
                compute.virtual_machines.begin_deallocate(rg, vm_name)
                with _lock:
                    for i in p["instances"]:
                        if i["id"] == instance_id: i["state"] = "stopped"
            return {"success": True, "action": action, "instance": vm_name}
        except Exception as e:
            return {"success": False, "error": str(e)}

    return {"success": False, "error": "Unknown provider"}


# ── Monitor thread management ─────────────────────────────────────────

def _start_monitor(provider):
    existing = _monitor_threads.get(provider)
    if existing and existing.is_alive():
        return
    from monitor import aws_monitor_loop, azure_monitor_loop
    p_state = _REGISTRY[provider]
    if provider == "aws":
        t = threading.Thread(target=aws_monitor_loop, args=(p_state,), daemon=True, name=f"monitor-{provider}")
    else:
        t = threading.Thread(target=azure_monitor_loop, args=(p_state,), daemon=True, name=f"monitor-{provider}")
    _monitor_threads[provider] = t
    t.start()
    print(f"[MONITOR] {provider.upper()} thread started")


def _stop_monitor(provider):
    # Thread exits on its own when provider_state["connected"] becomes False
    pass


def _aws_error(err):
    if "InvalidClientTokenId" in err: return "Invalid Access Key ID. Please check your credentials."
    if "SignatureDoesNotMatch" in err: return "Invalid Secret Access Key."
    if "AccessDenied" in err: return "Access denied. IAM user needs: ec2:DescribeInstances, sts:GetCallerIdentity."
    if "ExpiredToken" in err: return "AWS credentials have expired. Please create new access keys."
    return err
