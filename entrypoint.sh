#!/bin/sh
# kubectl finds the service-account token itself (in-cluster config); it is not copied
# into the environment.
exec node src/server.js
