#!/bin/bash
kubectl delete -k kustomize/overlay/local/api
kubectl delete job run-dbmate-migrations --ignore-not-found
kubectl delete -k kustomize/overlay/local/ui
